import {
  locateHighlight,
  trimRange,
  type HighlightField,
  type HighlightRange,
  type QuestionHighlight,
} from "@/lib/question-highlights";

const MARK = "lq-mark";

export function fieldElement(root: HTMLElement, field: HighlightField) {
  return root.querySelector<HTMLElement>(`[data-highlight-field="${field}"]`);
}

/** Converte posições do texto em um Range do DOM. */
export function toDomRange(element: HTMLElement, start: number, end: number) {
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let started = false;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const next = offset + node.length;
    if (!started && start < next) {
      range.setStart(node, start - offset);
      started = true;
    }
    if (started && end <= next) {
      range.setEnd(node, end - offset);
      return range;
    }
    offset = next;
  }
  return null;
}

/** Trecho selecionado dentro de um único campo. O que passar do campo é cortado. */
export function readSelection(root: HTMLElement): HighlightRange | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  const startNode = range.startContainer;
  const element = (startNode instanceof Element ? startNode : startNode.parentElement)?.closest(
    "[data-highlight-field]",
  );
  if (!(element instanceof HTMLElement) || !root.contains(element)) return null;

  const before = document.createRange();
  before.selectNodeContents(element);
  before.setEnd(range.startContainer, range.startOffset);
  const text = element.textContent ?? "";
  const start = before.toString().length;
  const end = element.contains(range.endContainer) ? start + range.toString().length : text.length;
  const trimmed = trimRange(text, start, end);
  return trimmed && { field: element.dataset.highlightField as HighlightField, ...trimmed };
}

/**
 * Pinta os destaques com a CSS Custom Highlight API, sem mexer no HTML da questão.
 * Sem suporte no navegador, a lista de destaques continua mostrando cada trecho.
 */
export function paintHighlights(root: HTMLElement, highlights: QuestionHighlight[]) {
  if (typeof Highlight === "undefined" || !CSS.highlights) return () => undefined;
  const ranges = highlights.flatMap((highlight) => {
    const element = fieldElement(root, highlight.field);
    const place = element && locateHighlight(element.textContent ?? "", highlight);
    const range = place && toDomRange(element, place.start, place.end);
    return range ? [range] : [];
  });
  const mark = new Highlight(...ranges);
  CSS.highlights.set(MARK, mark);
  return () => {
    if (CSS.highlights.get(MARK) === mark) CSS.highlights.delete(MARK);
  };
}
