"use client";

import { useId, useState } from "react";
import { ExternalLink as ExternalLinkIcon, Globe, ShieldCheck } from "lucide-react";
import { formatLinkLabel, parseSafeExternalUrl } from "@/lib/safe-url";
import type { ReferenceLink } from "@/lib/reference-links";

export function ReferenceLinks({ references, trusted = true, compact = false }: { references: ReferenceLink[]; trusted?: boolean; compact?: boolean }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const valid = references.flatMap((ref): Array<ReferenceLink & { safe: NonNullable<ReturnType<typeof parseSafeExternalUrl>> }> => {
    const safe = parseSafeExternalUrl(ref.href);
    return safe ? [{ ...ref, safe }] : [];
  });
  const aws = valid.filter((ref) => ref.safe!.isAws);
  const external = valid.filter((ref) => !ref.safe!.isAws);
  if (!valid.length) return null;
  const label = (ref: typeof valid[number]) => formatLinkLabel(ref.safe!).label;
  const shown = !trusted || expanded || valid.length < 5 ? valid : valid.slice(0, 3);
  const shownAws = shown.filter((ref) => ref.safe!.isAws);
  const shownExternal = shown.filter((ref) => !ref.safe!.isAws);
  const contents = <>
    {shownAws.length > 0 && <ul className="list-none p-0" style={{ boxShadow: "inset 4px 0 0 var(--pixel-accent)" }}>
      <li className="flex items-center gap-2 py-2 pl-4 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--pixel-text)]"><ShieldCheck aria-hidden="true" size={14} className="text-[var(--pixel-accent)]" />AWS · FONTE OFICIAL</li>
      {shownAws.map((ref) => trusted ? <ReferenceItem key={ref.href} refLink={ref} label={label(ref)} compact={compact} /> : <UntrustedReferenceItem key={ref.href} label={label(ref)} hostname={ref.safe!.hostname} />)}
    </ul>}
    {shownExternal.length > 0 && <div className={shownAws.length ? "border-t-2 border-dashed border-[var(--pixel-border)]" : ""}>
      <ul className="list-none border-l-2 border-dashed border-[var(--pixel-subtext)] py-1 pl-4">
        <li className="flex items-center gap-2 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--pixel-subtext)]"><Globe aria-hidden="true" size={14} />EXTERNOS · NÃO VERIFICADOS</li>
        {shownExternal.map((ref) => trusted ? <ReferenceItem key={ref.href} refLink={ref} label={ref.safe!.hostname} external compact={compact} /> : <UntrustedReferenceItem key={ref.href} label={ref.safe!.hostname} hostname={ref.safe!.hostname} />)}
      </ul>
    </div>}
    {trusted && valid.length >= 5 && <button type="button" aria-expanded={expanded} aria-controls={`${id}-items`} onClick={() => setExpanded(!expanded)} className="min-h-11 w-full border-2 border-[var(--pixel-border)] shadow-[2px_2px_0_0_var(--pixel-border)] font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--pixel-text)] hover:bg-[var(--pixel-muted)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--pixel-text)]">{expanded ? "MENOS ▲" : `MAIS ${valid.length - 3} ▼`}</button>}
  </>;
  const header = <div id={id} className="flex items-center justify-between border-b-2 border-[var(--pixel-border)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em]"><span className="text-[var(--pixel-text)]">REFERÊNCIAS</span><span className="text-[var(--pixel-subtext)]">{valid.length}</span></div>;
  if (compact) return <details aria-labelledby={id} className="mt-4 border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)]"><summary id={id} className="flex min-h-11 cursor-pointer items-center px-3 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--pixel-text)]">REFERÊNCIAS{aws.length ? ` · ${aws.length} AWS` : ""}{external.length ? ` · ${external.length} EXTERNO` : ""} ▼</summary>{contents}</details>;
  return <div className="mt-4 border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)]" role="group" aria-labelledby={id}>{header}<div id={`${id}-items`}>{contents}</div></div>;
}

function ReferenceItem({ refLink, label, external = false, compact = false }: { refLink: ReferenceLink & { safe: NonNullable<ReturnType<typeof parseSafeExternalUrl>> }; label: React.ReactNode; external?: boolean; compact?: boolean }) {
  const path = refLink.safe.url.pathname || "/";
  return <li><a href={refLink.safe.url.href} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={`${typeof label === "string" ? label : "Referência"} — ${refLink.safe.hostname} (abre em nova aba)${external ? ", link externo não verificado" : ""}`} title={external ? refLink.safe.url.href : undefined} className={`grid min-h-11 grid-cols-[1fr_auto] items-center gap-2 px-3 ${compact ? "py-1.5" : "py-2"} text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--pixel-text)] hover:bg-[var(--pixel-muted)] [&:hover_.ref-label]:underline [&:hover_.ref-label]:decoration-2 ${external ? "[&:hover_.ref-label]:decoration-[var(--pixel-subtext)]" : "[&:hover_.ref-label]:decoration-[var(--pixel-accent)]"}`}><span className={`min-w-0 ${compact ? "flex" : ""}`}><span className={`ref-label font-reading text-sm font-semibold ${compact ? "truncate" : "block truncate"}`}>{label}</span>{compact ? <span className="ml-1 truncate font-code text-xs text-[var(--pixel-subtext)]">· {external ? path : refLink.safe.hostname}</span> : <span className="block truncate font-code text-xs text-[var(--pixel-subtext)]">{external ? path : refLink.safe.hostname}</span>}</span><ExternalLinkIcon aria-hidden="true" size={14} /></a></li>;
}

function UntrustedReferenceItem({ label, hostname }: { label: React.ReactNode; hostname: string }) {
  return <li className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-2 px-3 py-2 text-[var(--pixel-text)]"><span className="min-w-0"><span className="ref-label block truncate font-reading text-sm font-semibold">{label}</span><span className="block truncate font-code text-xs text-[var(--pixel-subtext)]">{hostname}</span></span></li>;
}
