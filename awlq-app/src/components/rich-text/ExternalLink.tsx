import { ExternalLink as ExternalLinkIcon, Link2Off } from "lucide-react";
import { formatLinkLabel, parseSafeExternalUrl } from "@/lib/safe-url";

export function ExternalLink({ href, children, trusted = true }: { href: unknown; children?: React.ReactNode; trusted?: boolean }) {
  const safe = parseSafeExternalUrl(href);
  const label = children ?? String(href ?? "");
  if (!safe) return <span>{label}</span>;
  if (!trusted) return <span className="cursor-text text-[var(--pixel-text)]">{children != null && String(children) !== safe.url.href ? <>{children} </> : null}<Link2Off aria-hidden="true" size="0.75em" className="inline text-[var(--pixel-subtext)]" /> <span className="font-code text-xs text-[var(--pixel-subtext)]">{safe.hostname}</span><span className="sr-only"> (link desativado: conteúdo de outro usuário)</span></span>;

  const formatted = formatLinkLabel(safe, children);
  return <a href={safe.url.href} target="_blank" rel="noopener noreferrer nofollow ugc" className="[overflow-wrap:anywhere] [box-decoration-break:clone] text-[var(--pixel-text)] underline decoration-2 underline-offset-[3px] decoration-[var(--pixel-accent)] transition-colors duration-100 ease-out hover:bg-[var(--pixel-muted)] active:bg-[var(--pixel-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-text)] motion-reduce:transition-none">{formatted.label}{formatted.hostname && <span className="ml-1 font-code text-xs font-normal text-[var(--pixel-subtext)]">· {formatted.hostname}</span>}<span className="sr-only"> (abre em nova aba)</span><ExternalLinkIcon aria-hidden="true" size="0.75em" className="ml-1 inline align-[-0.1em]" /></a>;
}
