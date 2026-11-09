import { describe, expect, it } from "vitest";
import { formatLinkLabel, parseSafeExternalUrl } from "@/lib/safe-url";
import { extractReferenceLinks } from "@/lib/reference-links";

describe("safe external URLs", () => {
  it.each(["//evil.example", "/relativo", "mailto:a@b.com", "javascript:alert(1)", "data:text/html,x", ""]) ("rejects %s", (href) => expect(parseSafeExternalUrl(href)).toBeNull());
  it("classifies AWS using the parsed hostname", () => {
    expect(parseSafeExternalUrl("https://docs.aws.amazon.com/x")?.isAws).toBe(true);
    expect(parseSafeExternalUrl("https://docs.aws.amazon.com.evil.example")?.isAws).toBe(false);
    expect(parseSafeExternalUrl("https://evil.com/?x=aws.amazon.com")?.isAws).toBe(false);
  });
  it("keeps link validation in the ExternalLink component", () => {
    expect(parseSafeExternalUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("formatLinkLabel", () => {
  it("formats AWS docs URLs with service and page slugs", () => {
    const safe = parseSafeExternalUrl("https://docs.aws.amazon.com/apigateway/latest/developerguide/stage-variables.html")!;
    expect(formatLinkLabel(safe).label).toBe("AWS Docs · apigateway › stage-variables");
  });
  it("uses visible markdown text and exposes its hostname", () => {
    const safe = parseSafeExternalUrl("https://example.com/a")!;
    expect(formatLinkLabel(safe, "guia")).toEqual({ label: "guia", hostname: "example.com" });
  });
  it("does not treat AWS lookalikes as AWS", () => {
    const safe = parseSafeExternalUrl("https://docs.aws.amazon.com.evil.example/foo")!;
    expect(formatLinkLabel(safe).label).toBe("docs.aws.amazon.com.evil.example/foo");
  });
});

describe("extractReferenceLinks", () => {
  it("extracts and deduplicates the final reference footer", () => {
    expect(extractReferenceLinks("Corpo\n**Referências AWS:** https://docs.aws.amazon.com/a. https://example.com/x"))
      .toEqual({ body: "Corpo", references: [
        { href: "https://docs.aws.amazon.com/a", hostname: "docs.aws.amazon.com", label: "AWS Docs" },
        { href: "https://example.com/x", hostname: "example.com", label: "example.com" },
      ] });
  });
});
