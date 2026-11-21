import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RichText } from "@/components/rich-text/RichText";
import { ReferenceLinks } from "@/components/rich-text/ReferenceLinks";
import { QuestionReviewPanel } from "@/features/study/components/QuestionReviewPanel";
import { ReviewWorkspace } from "@/features/study/review/components/ReviewWorkspace";
import type { ReviewItem } from "@/features/study/review/types";

describe("review rich text safety", () => {
  it("does not render remote markdown images", () => {
    const markup = renderToStaticMarkup(<RichText text="![x](https://evil.example/a.png)" showReferences />);
    expect(markup).not.toContain("<img");
  });

  it("groups verified AWS references separately from external hosts", () => {
    const markup = renderToStaticMarkup(<ReferenceLinks trusted references={[
      { href: "https://docs.aws.amazon.com/a.html", hostname: "docs.aws.amazon.com", label: "AWS Docs" },
      { href: "https://github.com/x", hostname: "github.com", label: "github.com" },
      { href: "https://docs.aws.amazon.com.evil.example/b", hostname: "docs.aws.amazon.com.evil.example", label: "docs.aws.amazon.com.evil.example" },
    ]} />);
    expect(markup).toContain("AWS · FONTE OFICIAL");
    expect(markup).toContain("EXTERNOS · NÃO VERIFICADOS");
    expect(markup).toContain("docs.aws.amazon.com.evil.example");
    expect(markup.match(/<a\b/g)).toHaveLength(3);
    expect(markup).not.toContain("<img");
  });

  it("renders read only explanation links as text without an AWS references block", () => {
    const markup = renderToStaticMarkup(<RichText trustLinks={false} showReferences text="Leia https://evil.example/path.\n\nReferências AWS: https://docs.aws.amazon.com/x.html" />);
    expect(markup).not.toContain("<a");
    expect(markup).not.toContain("AWS · FONTE OFICIAL");
    expect(markup).toContain("evil.example");
    expect(markup).not.toContain("<img");
  });

  it("renders a unified question panel with a distinct partial outcome", () => {
    const item: ReviewItem = { questionId: "q1", index: 0, statement: "Enunciado", questionType: "multi", options: [{ option: "A", text: "Correta", explanation: "Explicação", isCorrect: true, isSelected: true }, { option: "B", text: "Faltou", explanation: "", isCorrect: true, isSelected: false }], outcome: "partial", flashcardSeed: { questionId: "q1", statement: "Enunciado", correctOptionsText: ["Correta", "Faltou"] } };
    const markup = renderToStaticMarkup(<ReviewWorkspace items={[item]} session={{ kind: "KC", title: "KC" }} capabilities={{ hasTiming: false, hasConfidence: false, hasMarked: false, hasTopics: false }} />);
    expect(markup).toContain("PARCIAL · 1 DE 2 CERTAS");
    expect(markup).toContain("Questão 1 de 1");
    expect(markup).not.toContain("Modo de revisão");
  });

  it.each(["EXPLAIN_EACH", "KC"]) ("does not repeat question content in %s inline feedback", () => {
    const statement = "Por que usar o Amazon S3?";
    const optionText = "Armazenar objetos com alta durabilidade";
    const liveQuestion = `<article>${statement}<p>A) ${optionText}</p></article>`;
    const review = renderToStaticMarkup(<QuestionReviewPanel
      outcome="wrong"
      loading={false}
      options={[{ option: "A", text: optionText, explanation: "O S3 oferece armazenamento de objetos durável.", isCorrect: true, isSelected: false }]}
      questionStatement={statement}
      hideQuestionContent
    />);
    const markup = `${liveQuestion}${review}`;

    expect(markup.split(statement)).toHaveLength(2);
    expect(markup.split(optionText)).toHaveLength(2);
    expect(markup).toContain("O S3 oferece armazenamento de objetos durável.");
    expect(review).toContain("A)");
    expect(review).not.toContain(optionText);
  });

  it("keeps full question content when the inline feedback option is omitted", () => {
    const markup = renderToStaticMarkup(<QuestionReviewPanel
      outcome="correct"
      loading={false}
      options={[{ option: "A", text: "Alternativa completa", explanation: "Explicação", isCorrect: true, isSelected: true }]}
      questionStatement="Enunciado completo"
    />);

    expect(markup).toContain("Enunciado completo");
    expect(markup).toContain("Alternativa completa");
  });
});
