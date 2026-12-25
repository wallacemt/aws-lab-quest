"use client";

import { useEffect, useState, type RefObject } from "react";
import { Highlighter } from "lucide-react";
import { PixelButton } from "@/components/ui/pixel-button";
import {
  addHighlight,
  HIGHLIGHT_LIMITS,
  highlightFieldLabel,
  splitSentences,
  type HighlightField,
  type HighlightRange,
  type QuestionHighlight,
} from "@/lib/question-highlights";
import { fieldElement, paintHighlights, readSelection } from "./highlight-dom";
import { HighlightList } from "./HighlightList";

// No celular o toque no botão desfaz a seleção antes do clique chegar.
const SELECTION_GRACE_MS = 300;

/** Ferramentas de destaque da questão que está em `rootRef`. */
export function HighlightTools({
  rootRef,
  highlights,
  onChange,
}: {
  rootRef: RefObject<HTMLElement | null>;
  highlights: QuestionHighlight[];
  onChange: (next: QuestionHighlight[]) => void;
}) {
  const [selected, setSelected] = useState<HighlightRange | null>(null);
  const [message, setMessage] = useState("");

  useEffect(
    () => (rootRef.current ? paintHighlights(rootRef.current, highlights) : undefined),
    [rootRef, highlights],
  );

  useEffect(() => {
    let timer = 0;
    function onSelectionChange() {
      window.clearTimeout(timer);
      const next = rootRef.current && readSelection(rootRef.current);
      if (next) setSelected(next);
      else timer = window.setTimeout(() => setSelected(null), SELECTION_GRACE_MS);
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [rootRef]);

  function add(range: HighlightRange) {
    const element = rootRef.current && fieldElement(rootRef.current, range.field);
    if (!element) return;
    const next = addHighlight(highlights, range, element.textContent ?? "");
    if (next === highlights) {
      setMessage(
        `Não coube: use trechos de até ${HIGHLIGHT_LIMITS.quote} letras e no máximo ${HIGHLIGHT_LIMITS.perQuestion} por questão.`,
      );
      return;
    }
    setMessage("Trecho destacado.");
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {selected && (
        <div className="marks-bar">
          <PixelButton
            // Mantém a seleção viva até o clique.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              add(selected);
              window.getSelection()?.removeAllRanges();
              setSelected(null);
            }}
          >
            <Highlighter size={16} aria-hidden="true" />
            Destacar trecho
          </PixelButton>
        </div>
      )}
      <p role="status" className="sr-only">
        {message}
      </p>
      {message.startsWith("Não") && (
        <p className="marks-warning" aria-hidden="true">
          {message}
        </p>
      )}
      <HighlightList highlights={highlights} onChange={onChange} />
      <SentencePicker rootRef={rootRef} highlights={highlights} onChange={onChange} onAdd={add} />
    </div>
  );
}

type Sentence = HighlightRange & { text: string };

/** Caminho sem ponteiro: cada frase da questão vira um botão de ligar e desligar. */
function SentencePicker({
  rootRef,
  highlights,
  onChange,
  onAdd,
}: {
  rootRef: RefObject<HTMLElement | null>;
  highlights: QuestionHighlight[];
  onChange: (next: QuestionHighlight[]) => void;
  onAdd: (range: HighlightRange) => void;
}) {
  const [sentences, setSentences] = useState<Sentence[]>([]);

  function load() {
    const fields = rootRef.current?.querySelectorAll<HTMLElement>("[data-highlight-field]") ?? [];
    setSentences(
      [...fields].flatMap((element) => {
        const text = element.textContent ?? "";
        const field = element.dataset.highlightField as HighlightField;
        return splitSentences(text).map(({ start, end }) => ({
          field,
          start,
          end,
          text: text.slice(start, end),
        }));
      }),
    );
  }

  return (
    <details className="marks-picker" onToggle={(event) => event.currentTarget.open && load()}>
      <summary>
        <Highlighter size={16} aria-hidden="true" />
        Destacar por frase
      </summary>
      <p className="marks-hint">
        Você também pode selecionar qualquer trecho do texto e usar “Destacar trecho”.
      </p>
      <ul>
        {sentences.map((sentence) => {
          const covering = highlights.find(
            (h) => h.field === sentence.field && h.start <= sentence.start && h.end >= sentence.end,
          );
          return (
            <li key={`${sentence.field}-${sentence.start}`}>
              <button
                type="button"
                aria-pressed={Boolean(covering)}
                onClick={() =>
                  covering ? onChange(highlights.filter((h) => h !== covering)) : onAdd(sentence)
                }
              >
                <span className="marks-field">{highlightFieldLabel(sentence.field)}</span>
                {sentence.text}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
