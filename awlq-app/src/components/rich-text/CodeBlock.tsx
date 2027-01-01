"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { PixelButton } from "@/components/ui/pixel-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CODE_COLLAPSE_CHARS, CODE_COLLAPSE_LINES } from "@/lib/rich-text-constants";

const LANGUAGE_LABEL: Record<string, string> = {
  json: "JSON",
  bash: "TERMINAL",
  python: "PYTHON",
  html: "HTML",
  yaml: "YAML",
};

export function CodeBlock({ text, language }: { text: string; language: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const copiedTimeout = useRef<number | undefined>(undefined);
  const lines = text.split("\n").length;
  const collapsible = lines > CODE_COLLAPSE_LINES || text.length > CODE_COLLAPSE_CHARS;
  useEffect(
    () => () => {
      if (copiedTimeout.current) window.clearTimeout(copiedTimeout.current);
    },
    [],
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyFailed(false);
      if (copiedTimeout.current) window.clearTimeout(copiedTimeout.current);
      copiedTimeout.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyFailed(true);
      setExpanded(true);
      window.setTimeout(() => {
        if (codeRef.current) {
          const range = document.createRange();
          range.selectNodeContents(codeRef.current);
          window.getSelection()?.removeAllRanges();
          window.getSelection()?.addRange(range);
        }
      }, 0);
    }
  }
  function toggle() {
    if (expanded && rootRef.current && rootRef.current.getBoundingClientRect().top < 0)
      rootRef.current.scrollIntoView({
        block: "nearest",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    setExpanded(!expanded);
  }
  return (
    <div
      ref={rootRef}
      className="my-3 min-w-0 max-w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] [overflow-wrap:anywhere]"
    >
      <div className="flex min-h-11 items-center justify-between border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] px-3 py-1">
        <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--pixel-subtext)]">
          {LANGUAGE_LABEL[language] ?? "CÓDIGO"}
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={copied ? "Código copiado" : "Copiar bloco"}
              onClick={() => void copy()}
              className="flex h-8 w-8 items-center justify-center border-2 border-[var(--pixel-border)] shadow-[2px_2px_0_0_var(--pixel-border)] text-[var(--pixel-subtext)] hover:bg-[var(--pixel-muted)] hover:text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-text)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
            >
              {copied ? (
                <Check size={16} />
              ) : (
                <Copy size={16} className={copyFailed ? "text-[var(--pixel-danger)]" : ""} />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>{copied ? "Copiado" : "Copiar"}</TooltipContent>
        </Tooltip>
      </div>
      <div className="relative bg-[var(--pixel-muted)] px-3 py-3">
        <pre
          id={id}
          ref={codeRef}
          className="max-w-full overflow-hidden whitespace-pre-wrap font-code text-[0.8125rem] leading-[1.6] [overflow-wrap:anywhere]"
          style={
            collapsible && !expanded
              ? { maxHeight: `calc(${CODE_COLLAPSE_LINES} * 1.6em)` }
              : undefined
          }
        >
          <code>{text}</code>
        </pre>
        {collapsible && !expanded && (
          <div
            aria-hidden="true"
            className="pixel-fade-steps pointer-events-none absolute inset-x-0 bottom-0 h-8 [--fade-bg:var(--pixel-muted)]"
          >
            <span className="pixel-caret absolute bottom-1 right-2 border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] px-1 font-mono text-[10px] text-[var(--pixel-text)]">
              ▼
            </span>
          </div>
        )}
      </div>
      {collapsible && (
        <PixelButton
          type="button"
          variant="ghost"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={toggle}
          className="min-h-11 w-full px-2 py-1 text-[10px] !shadow-[2px_2px_0_0_var(--pixel-border)] sm:ml-auto sm:mt-1 sm:w-fit"
        >
          {expanded ? "RECOLHER ▲" : `MOSTRAR TUDO · ${lines} LINHAS ▼`}
        </PixelButton>
      )}
      <span aria-live="polite" className="sr-only">
        {copyFailed
          ? "Não foi possível copiar — o código foi selecionado"
          : copied
            ? "Código copiado"
            : ""}
      </span>
    </div>
  );
}
