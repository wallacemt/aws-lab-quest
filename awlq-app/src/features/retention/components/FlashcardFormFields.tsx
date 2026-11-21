"use client";

import type { RefObject } from "react";
import type { FlashcardInput } from "@/features/retention/services/retention-api";
import { Input } from "@/components/ui/input";

export function FieldCounter({ id, value, limit }: { id: string; value: string; limit: number }) {
  const closeToLimit = value.length >= limit * 0.9;
  return <p id={id} className="text-right font-mono text-[10px] text-[var(--pixel-subtext)]">{closeToLimit && "QUASE NO LIMITE · "}{value.length} / {limit}</p>;
}

export function FlashcardFormFields({ form, onChange, disabled = false, errors = {}, frontRef }: { form: FlashcardInput; onChange: (form: FlashcardInput) => void; disabled?: boolean; errors?: Record<string, string>; frontRef?: RefObject<HTMLTextAreaElement | null> }) {
  return <>
    <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Pergunta<textarea ref={frontRef} value={form.front} onChange={(event) => onChange({ ...form, front: event.target.value })} maxLength={300} rows={4} required disabled={disabled} aria-invalid={Boolean(errors.front)} aria-describedby={errors.front ? "front-error" : "front-count"} className={`w-full border-2 bg-transparent px-2.5 py-2 font-reading text-base text-[var(--pixel-text)] ${errors.front ? "border-[var(--pixel-danger)]" : "border-[var(--pixel-border)]"}`} /></label>{errors.front && <p id="front-error" className="font-reading text-sm text-[var(--pixel-danger)]">{errors.front}</p>}<FieldCounter id="front-count" value={form.front} limit={300} />
    <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Resposta<textarea value={form.back} onChange={(event) => onChange({ ...form, back: event.target.value })} maxLength={2000} rows={8} required disabled={disabled} aria-invalid={Boolean(errors.back)} aria-describedby={errors.back ? "back-error" : "back-count"} className={`w-full border-2 bg-transparent px-2.5 py-2 font-reading text-base text-[var(--pixel-text)] ${errors.back ? "border-[var(--pixel-danger)]" : "border-[var(--pixel-border)]"}`} /></label>{errors.back && <p id="back-error" className="font-reading text-sm text-[var(--pixel-danger)]">{errors.back}</p>}<FieldCounter id="back-count" value={form.back} limit={2000} />
    <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Dica<Input value={form.hint ?? ""} onChange={(event) => onChange({ ...form, hint: event.target.value })} maxLength={300} disabled={disabled} aria-invalid={Boolean(errors.hint)} aria-describedby={errors.hint ? "hint-error" : "hint-count"} className={`font-reading normal-case ${errors.hint ? "border-[var(--pixel-danger)]" : ""}`} /></label>{errors.hint && <p id="hint-error" className="font-reading text-sm text-[var(--pixel-danger)]">{errors.hint}</p>}<FieldCounter id="hint-count" value={form.hint ?? ""} limit={300} />
    <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Tópico<input value={form.topic ?? ""} onChange={(event) => onChange({ ...form, topic: event.target.value })} disabled={disabled} className="min-h-10 border-2 border-[var(--pixel-border)] bg-transparent px-2.5 font-reading text-base text-[var(--pixel-text)]" /></label>
  </>;
}
