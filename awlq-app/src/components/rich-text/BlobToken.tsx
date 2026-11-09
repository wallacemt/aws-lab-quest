"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Binary, Check, Copy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function BlobToken({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [canScrollMore, setCanScrollMore] = useState(false);
  const id = useId();
  const valueRef = useRef<HTMLDivElement>(null);
  const copiedTimeout = useRef<number | undefined>(undefined);
  const preview = `${text.slice(0, 12)}…${text.slice(-6)}`;
  useEffect(() => () => { if (copiedTimeout.current) window.clearTimeout(copiedTimeout.current); }, []);
  const setValueElement = useCallback((element: HTMLDivElement | null) => {
    valueRef.current = element;
    if (element) setCanScrollMore(element.scrollHeight > element.clientHeight);
  }, []);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied(true); setCopyFailed(false); if (copiedTimeout.current) window.clearTimeout(copiedTimeout.current); copiedTimeout.current = window.setTimeout(() => setCopied(false), 2000); }
    catch { setCopied(false); setCopyFailed(true); setExpanded(true); window.setTimeout(() => { const selection = window.getSelection(); const range = document.createRange(); if (valueRef.current) { range.selectNodeContents(valueRef.current); selection?.removeAllRanges(); selection?.addRange(range); } }, 0); }
  }
  return <div role="group" aria-label={`Token codificado, ${text.length} caracteres`} className="my-3 flex min-w-0 flex-wrap items-center gap-2 border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] px-2 py-1 [overflow-wrap:anywhere]">
    <Binary aria-hidden="true" size={14} className="text-[var(--pixel-subtext)]" /><span aria-hidden="true" className="min-w-0 font-code text-xs text-[var(--pixel-text)]">{preview}</span><span className="font-reading text-xs text-[var(--pixel-subtext)]">· {text.length} caracteres</span>
    <div className="ml-auto flex items-center gap-2"><Tooltip><TooltipTrigger asChild><button type="button" aria-expanded={expanded} aria-controls={id} aria-label={expanded ? "Ocultar token completo" : "Mostrar token completo"} onClick={() => setExpanded(!expanded)} className="flex h-8 w-8 items-center justify-center border-2 border-[var(--pixel-border)] shadow-[2px_2px_0_0_var(--pixel-border)] font-mono text-[10px] text-[var(--pixel-text)] hover:bg-[var(--pixel-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-text)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11">{expanded ? "▲" : "▼"}</button></TooltipTrigger><TooltipContent>{expanded ? "Ocultar token" : "Mostrar token"}</TooltipContent></Tooltip><Tooltip><TooltipTrigger asChild><button type="button" aria-label="Copiar token" onClick={() => void copy()} className="flex h-8 w-8 items-center justify-center border-2 border-[var(--pixel-border)] shadow-[2px_2px_0_0_var(--pixel-border)] text-[var(--pixel-subtext)] hover:bg-[var(--pixel-card)] hover:text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-text)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11">{copied ? <Check aria-hidden="true" size={16} className="text-[var(--pixel-text)]" /> : <Copy aria-hidden="true" size={16} className={copyFailed ? "text-[var(--pixel-danger)]" : ""} />}</button></TooltipTrigger><TooltipContent>{copied ? "Token copiado" : "Copiar token"}</TooltipContent></Tooltip></div>
    {expanded && <div id={id} ref={setValueElement} role="region" aria-label={`Token completo, ${text.length} caracteres`} tabIndex={0} onScroll={(event) => setCanScrollMore(event.currentTarget.scrollTop + event.currentTarget.clientHeight < event.currentTarget.scrollHeight)} className="relative mt-2 max-h-40 w-full overflow-y-auto border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] p-3 pr-8 font-code text-xs leading-[1.6] break-all [user-select:all] focus-visible:outline-2 focus-visible:outline-[var(--pixel-text)]">{text}{canScrollMore && <span aria-hidden="true" className="pixel-caret sticky bottom-0 float-right">▼</span>}</div>}
    <span aria-live="polite" className="sr-only">{copyFailed ? "Não foi possível copiar — o token foi selecionado" : copied ? "Token copiado" : ""}</span>
  </div>;
}
