"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Info, Layers2, Loader2, Pencil, Scissors, Sparkles, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { PixelButton } from "@/components/ui/pixel-button";
import { RichText } from "@/components/rich-text/RichText";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FlashcardFormFields } from "@/features/retention/components/FlashcardFormFields";
import { createFlashcard, updateFlashcard, type Flashcard, type FlashcardInput } from "@/features/retention/services/retention-api";
import { buildFlashcardDraft, type FlashcardSeed } from "@/features/retention/lib/flashcard-seed";
import { getFlashcardSourceLabel } from "@/features/retention/lib/flashcard-source-labels";

type Props = { seed: FlashcardSeed; questionNumber?: number; trustLinks?: boolean };
type View = "preview" | "edit" | "exists";
const limits = { front: 300, back: 2000, hint: 300 } as const;

export function CreateFlashcardFromQuestion({ seed, questionNumber, trustLinks = true }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("preview");
  const [form, setForm] = useState<FlashcardInput>({ front: "", back: "", hint: "", topic: "" });
  const [card, setCard] = useState<Flashcard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [hasAutoCard, setHasAutoCard] = useState(false);
  const [status, setStatus] = useState<"created" | "exists" | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const frontRef = useRef<HTMLTextAreaElement>(null);
  const draft = buildFlashcardDraft(seed);
  const isExisting = status !== null && card !== null;
  const displayed = isExisting ? { front: card.front, back: card.back, hint: card.hint ?? "", topic: card.topic ?? "" } : form;
  const editedTruncatedFront = draft.truncatedFront && form.front.trim() !== draft.front;

  function openSheet() {
    if (card && status) { setForm({ front: card.front, back: card.back, hint: card.hint ?? "", topic: card.topic ?? "" }); setView("exists"); setError(null); setOpen(true); return; }
    const next = buildFlashcardDraft(seed);
    setForm({ front: next.front, back: next.back, hint: "", topic: next.topic ?? "" });
    setCard(null); setView("preview"); setError(null); setValidation({}); setHasAutoCard(false); setOpen(true);
  }
  function close() { if (!saving) setOpen(false); }
  function edit(target: View = "edit") { setView(target); requestAnimationFrame(() => frontRef.current?.focus()); }
  function validate() {
    const errors: Record<string, string> = {};
    const front = form.front.trim(); const back = form.back.trim(); const hint = form.hint?.trim() ?? "";
    if (!front) errors.front = "Escreva a pergunta do card.";
    else if (front.length > limits.front) errors.front = `A pergunta pode ter até 300 caracteres (agora tem ${front.length}).`;
    if (!back) errors.back = "Escreva a resposta do card.";
    else if (back.length > limits.back) errors.back = `A resposta pode ter até 2000 caracteres (agora tem ${back.length}).`;
    if (hint.length > limits.hint) errors.hint = `A dica pode ter até 300 caracteres (agora tem ${hint.length}).`;
    setValidation(errors);
    return Object.keys(errors).length === 0;
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(null);
    if (!validate()) { setView("edit"); requestAnimationFrame(() => frontRef.current?.focus()); return; }
    setSaving(true);
    try {
      if (isExisting && card) {
        const updated = await updateFlashcard(card.id, { front: form.front.trim(), back: form.back.trim(), hint: form.hint?.trim() || null, topic: form.topic?.trim() || null });
        setCard(updated.card); setView("exists"); toast.success("Flashcard atualizado"); return;
      }
      const result = await createFlashcard({ front: form.front.trim(), back: form.back.trim(), hint: form.hint?.trim() || null, topic: form.topic?.trim() || null, sourceQuestionId: seed.questionId });
      setCard(result.card); setHasAutoCard(Boolean(result.hasAutoCard));
      if (result.alreadyExisted) { setView("exists"); setStatus("exists"); return; }
      setStatus("created"); setOpen(false);
      const description = [result.summaryQueued ? "Ele já está na sua esteira. A IA vai resumir a pergunta em instantes." : "Ele já está na sua esteira de revisão.", result.hasAutoCard ? "Esta questão também tem um card automático; os dois ficam na esteira." : ""].filter(Boolean).join(" ");
      toast.success("Flashcard criado", { description });
    } catch (cause) {
      setError(cause instanceof Error && cause.message.includes("fetch") ? "Sem conexão com o servidor. Seus textos continuam aqui; tente de novo." : `Não foi possível criar o flashcard. ${cause instanceof Error ? cause.message : "Tente de novo."} Seus textos continuam aqui; tente de novo.`);
    } finally { setSaving(false); }
  }
  async function saveExisting(event: React.FormEvent) {
    event.preventDefault(); if (!card || !validate()) return;
    setSaving(true); setError(null);
    try {
      const result = await updateFlashcard(card.id, { front: form.front.trim(), back: form.back.trim(), hint: form.hint?.trim() || null, topic: form.topic?.trim() || null });
      setCard(result.card); setView("exists"); toast.success("Flashcard atualizado");
    } catch (cause) { setError(`Não foi possível salvar o flashcard. ${cause instanceof Error ? cause.message : "Tente de novo."}`); }
    finally { setSaving(false); }
  }
  const changeForm = (next: FlashcardInput) => { setForm(next); setValidation({}); };
  const description = `Da questão ${questionNumber ?? seed.questionId}${seed.topic ? ` · ${seed.topic}` : ""}`;

  return <>
    <PixelButton ref={triggerRef} variant="ghost" className="ml-auto min-h-11 px-2 text-[9px]" onClick={openSheet}><Layers2 size={15} />{status === "created" ? "FLASHCARD CRIADO" : status === "exists" ? "VER FLASHCARD" : "CRIAR FLASHCARD"}</PixelButton>
    <Sheet open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <SheetContent side="right" showCloseButton={!saving} onInteractOutside={(event) => saving && event.preventDefault()} className="w-full gap-0 border-l-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] p-0 text-[var(--pixel-text)] shadow-[-4px_4px_0_0_var(--pixel-shadow)] sm:max-w-md">
        <SheetHeader className="shrink-0 border-b-2 border-[var(--pixel-border)] pr-14"><SheetTitle className="font-mono text-[10px] uppercase">{view === "exists" ? "FLASHCARD DESTA QUESTÃO" : view === "edit" ? "EDITAR FLASHCARD" : "NOVO FLASHCARD"}</SheetTitle><SheetDescription className="font-reading text-[0.8rem] text-[var(--pixel-subtext)]">{view === "preview" ? `Prévia do flashcard criado a partir da questão ${questionNumber ?? ""}. ${description}` : description}</SheetDescription></SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {error && <div role="alert" className="flex gap-2 border-2 border-[var(--pixel-danger)] p-3 font-reading text-sm"><TriangleAlert className="h-4 w-4 shrink-0 text-[var(--pixel-danger)]" />{error}</div>}
          {view === "exists" && <div aria-live="polite" className="space-y-1 border-2 border-[var(--pixel-border)] p-3 font-reading text-sm"><p className="flex gap-2"><Info size={16} className="shrink-0 text-[var(--pixel-subtext)]" />Você já criou um flashcard desta questão. Ele está aqui embaixo.</p>{hasAutoCard && <p>Esta questão também tem um card automático na sua esteira.</p>}</div>}
          {draft.truncatedFront && view !== "exists" && (editedTruncatedFront ? <div className="flex gap-2 border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-reading text-[0.8rem]"><Scissors size={16} className="shrink-0 text-[var(--pixel-primary)]" />Você editou a pergunta: ela vai ficar exatamente como está, sem resumo da IA.</div> : <div className="flex gap-2 border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-reading text-[0.8rem]"><Sparkles size={16} className="shrink-0 text-[var(--pixel-primary)]" />A pergunta passou de 300 caracteres e foi cortada. Se você criar assim, a IA resume a pergunta em instantes; a resposta não muda.</div>)}
          {view !== "edit" ? <>
            {view === "exists" && card && <span className="w-fit border-2 border-[var(--pixel-border)] px-2 py-1 font-mono text-[10px]">{getFlashcardSourceLabel(card.source).longLabel}</span>}
            <section><h3 className="mb-2 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">PERGUNTA · FRENTE</h3><RichText text={displayed.front} trustLinks={trustLinks} className={`break-words font-reading text-[var(--pixel-text)] [overflow-wrap:anywhere] ${displayed.front.length <= 140 ? "text-xl font-semibold" : "text-base font-semibold"}`} /></section>
            {displayed.hint && <section><h3 className="mb-2 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">DICA</h3><p className="whitespace-pre-line font-reading text-sm text-[var(--pixel-subtext)]">{displayed.hint}</p></section>}
            <section className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] p-3"><h3 className="mb-2 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">RESPOSTA · VERSO</h3><RichText text={displayed.back} trustLinks={trustLinks} className="whitespace-pre-line break-words font-reading text-base leading-relaxed [overflow-wrap:anywhere]" /></section>
            {displayed.topic && <dl className="font-reading text-[0.8rem]"><dt className="font-mono text-[10px] text-[var(--pixel-subtext)]">TÓPICO</dt><dd>{displayed.topic}</dd></dl>}
          </> : <form id="flashcard-edit-form" onSubmit={isExisting ? saveExisting : submit} className="flex flex-col gap-3"><FlashcardFormFields form={form} onChange={changeForm} disabled={saving} errors={validation} frontRef={frontRef} /></form>}
        </div>
        <SheetFooter className="shrink-0 border-t-2 border-[var(--pixel-border)]">
          {view === "preview" && <><PixelButton autoFocus onClick={(event) => void submit(event as unknown as React.FormEvent)} disabled={saving} className="min-h-11 w-full">{saving ? <><Loader2 className="h-4 w-4 animate-spin" />CRIANDO…</> : "CRIAR FLASHCARD"}</PixelButton><PixelButton variant="ghost" onClick={() => edit()} className="min-h-11 w-full"><Pencil size={14} />EDITAR ANTES</PixelButton></>}
          {view === "edit" && <><PixelButton form="flashcard-edit-form" type="submit" disabled={saving} className="min-h-11 w-full">{saving ? <><Loader2 className="h-4 w-4 animate-spin" />{isExisting ? "SALVANDO…" : "CRIANDO…"}</> : "CRIAR FLASHCARD"}</PixelButton><PixelButton variant="ghost" disabled={saving} onClick={() => setView(isExisting ? "exists" : "preview")} className="min-h-11">VOLTAR À PRÉVIA</PixelButton></>}
          {view === "exists" && <><PixelButton variant="ghost" onClick={() => { if (card) { setForm({ front: card.front, back: card.back, hint: card.hint ?? "", topic: card.topic ?? "" }); edit(); } }} className="min-h-11"><Pencil size={14} />EDITAR</PixelButton><a href="/flashcards" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center justify-center gap-2 border-2 border-[var(--pixel-border)] px-4 font-mono text-xs uppercase"><ArrowUpRight size={14} />ABRIR EM FLASHCARDS<span className="sr-only"> (abre em nova aba)</span></a><PixelButton variant="ghost" onClick={close} className="min-h-11">FECHAR</PixelButton></>}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </>;
}
