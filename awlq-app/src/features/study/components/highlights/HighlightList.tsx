"use client";

import { Trash2 } from "lucide-react";
import {
  HIGHLIGHT_LIMITS,
  highlightFieldLabel,
  type QuestionHighlight,
} from "@/lib/question-highlights";
import "./highlights.css";

/** Destaques da questão com as anotações. Sem `onChange`, só leitura. */
export function HighlightList({
  highlights,
  onChange,
}: {
  highlights: QuestionHighlight[];
  onChange?: (next: QuestionHighlight[]) => void;
}) {
  if (highlights.length === 0) return null;
  return (
    <section className="marks" aria-label="Destaques desta questão">
      <div className="marks-head">
        <p>Seus destaques ({highlights.length})</p>
        {onChange && (
          <button type="button" className="marks-clear" onClick={() => onChange([])}>
            Limpar todos
          </button>
        )}
      </div>
      <ul>
        {highlights.map((highlight) => (
          <li key={highlight.id}>
            <p>
              <span className="marks-field">{highlightFieldLabel(highlight.field)}</span>
              <mark>{highlight.quote}</mark>
            </p>
            {onChange ? (
              <div className="marks-edit">
                <input
                  type="text"
                  aria-label={`Anotação sobre "${highlight.quote}"`}
                  placeholder="Anotação (opcional)"
                  maxLength={HIGHLIGHT_LIMITS.note}
                  value={highlight.note ?? ""}
                  onChange={(event) =>
                    onChange(
                      highlights.map((item) =>
                        item === highlight ? { ...item, note: event.target.value } : item,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  className="marks-remove"
                  aria-label={`Remover destaque "${highlight.quote}"`}
                  onClick={() => onChange(highlights.filter((item) => item !== highlight))}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            ) : (
              highlight.note && <p className="marks-note">{highlight.note}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
