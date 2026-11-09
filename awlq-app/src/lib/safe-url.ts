import type { ReactNode } from "react";

export function parseSafeExternalUrl(href: unknown): { url: URL; hostname: string; isAws: boolean } | null {
  let url: URL;
  try { if (typeof href !== "string") return null; url = new URL(href); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const hostname = url.hostname;
  return { url, hostname, isAws: hostname === "aws.amazon.com" || hostname.endsWith(".aws.amazon.com") };
}

export function formatLinkLabel(safe: NonNullable<ReturnType<typeof parseSafeExternalUrl>>, children?: ReactNode): { label: ReactNode; hostname?: string } {
  if (children != null && String(children) !== safe.url.href && String(children) !== safe.url.toString()) return { label: children, hostname: safe.hostname };
  if (!safe.isAws) return { label: `${safe.hostname}${safe.url.pathname.length > 32 ? `${safe.url.pathname.slice(0, 32)}…` : safe.url.pathname}` };
  const segments = safe.url.pathname.split("/").filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  const page = (segments.at(-1) ?? "").replace(/\.html?$/i, "");
  const service = segments[0];
  const prefix = safe.hostname === "docs.aws.amazon.com" ? "AWS Docs" : "AWS";
  const label = service ? `${prefix} · ${service}${page && page !== service ? ` › ${page}` : ""}` : prefix;
  return { label };
}
