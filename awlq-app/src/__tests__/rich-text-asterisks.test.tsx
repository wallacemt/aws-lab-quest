import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichText } from "@/components/rich-text/RichText";

const render = (text: string) => renderToStaticMarkup(<RichText text={text} inline />);

describe("asteriscos no texto da questão", () => {
  it("mantém o negrito e mostra asteriscos soltos como texto", () => {
    expect(render("Use **S3** com s3:* e ec2:*")).toContain(
      "Use <strong>S3</strong> com s3:* e ec2:*",
    );
  });

  it("não abre itálico quando já há barra antes do asterisco", () => {
    const markup = render(String.raw`Copie C:\*logs\* agora`);
    expect(markup).not.toContain("<em>");
    expect(markup).toContain(String.raw`C:\*logs\* agora`);
  });
});
