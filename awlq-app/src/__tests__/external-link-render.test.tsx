import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ExternalLink } from "@/components/rich-text/ExternalLink";
import { ReferenceLinks } from "@/components/rich-text/ReferenceLinks";
import { CodeBlock } from "@/components/rich-text/CodeBlock";
import { TooltipProvider } from "@/components/ui/tooltip";

function renderLink(href: string) {
  return renderToStaticMarkup(<ExternalLink href={href}>texto</ExternalLink>);
}

describe("ExternalLink rendering", () => {
  // Guards against a regression where ExternalLink trusts href directly and
  // stops calling parseSafeExternalUrl before creating an anchor.
  it.each(["javascript:alert(1)", "//evil.example/login", "/relativo"])(
    "does not create an anchor for unsafe URL %s",
    (href) => {
      expect(renderLink(href)).not.toContain("<a");
    },
  );

  it("renders a safe AWS documentation link with its label", () => {
    const html = renderLink("https://docs.aws.amazon.com/foo");

    expect(html).toContain('<a href="https://docs.aws.amazon.com/foo"');
    expect(html).toContain("docs.aws.amazon.com");
    expect(html).not.toContain("AWS Docs");
  });

  it("formats a bare AWS URL as a source label", () => {
    const html = renderToStaticMarkup(<ExternalLink href="https://docs.aws.amazon.com/apigateway/latest/developerguide/stage-variables.html" />);
    expect(html).toContain("AWS Docs · apigateway › stage-variables");
  });

  it("does not label a lookalike hostname as AWS documentation", () => {
    expect(renderLink("https://docs.aws.amazon.com.evil.example/foo")).not.toContain("AWS Docs");
  });

  it("shows the destination host beside markdown text", () => {
    expect(renderToStaticMarkup(<ExternalLink href="https://example.com/path">Leia aqui</ExternalLink>)).toContain("example.com");
  });

  it("renders untrusted URLs as non-interactive text", () => {
    const html = renderToStaticMarkup(<ExternalLink href="https://docs.aws.amazon.com/foo" trusted={false}>documentação</ExternalLink>);
    expect(html).not.toContain("<a");
    expect(html).not.toContain("role=\"link\"");
    expect(html).not.toContain("AWS Docs");
    expect(html).toContain("docs.aws.amazon.com");
  });

  it("keeps verified and external references in visually separate groups", () => {
    const html = renderToStaticMarkup(<ReferenceLinks references={[
      { href: "https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars.html", hostname: "docs.aws.amazon.com", label: "AWS Docs" },
      { href: "https://example.com/questions/123", hostname: "example.com", label: "example.com" },
    ]} />);
    const external = html.slice(html.indexOf("EXTERNOS · NÃO VERIFICADOS"));
    expect(html).toContain("AWS · FONTE OFICIAL");
    expect(external).toContain("example.com");
    expect(external).not.toContain("AWS Docs");
    expect(external).not.toContain("var(--pixel-accent)");
  });

  it("renders untrusted references as text with hostnames and no anchors", () => {
    const html = renderToStaticMarkup(<ReferenceLinks trusted={false} references={[
      { href: "https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars.html", hostname: "docs.aws.amazon.com", label: "AWS Docs" },
      { href: "https://example.com/questions/123", hostname: "example.com", label: "Leia aqui" },
    ]} />);
    expect(html).not.toContain("<a");
    expect(html).toContain("AWS · FONTE OFICIAL");
    expect(html).toContain("EXTERNOS · NÃO VERIFICADOS");
    expect(html).toContain("AWS Docs");
    expect(html).toContain("docs.aws.amazon.com");
    expect(html).toContain("example.com");
    expect(html).not.toContain("MAIS");
  });

  it("preserves the complete collapsed code in the DOM", () => {
    const text = Array.from({ length: 20 }, (_, i) => `line-${i + 1}`).join("\n");
    const html = renderToStaticMarkup(<TooltipProvider><CodeBlock text={text} language="json" /></TooltipProvider>);
    expect(html).toContain("max-height:calc(12 * 1.6em)");
    expect(html).toContain("line-20");
    expect(html).toContain("pixel-fade-steps");
  });


});
