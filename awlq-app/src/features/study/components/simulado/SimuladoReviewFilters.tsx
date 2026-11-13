type Props = {
  outcome: "all" | "correct" | "wrong";
  onOutcomeChange: (value: Props["outcome"]) => void;
  topic: string;
  onTopicChange: (value: string) => void;
  topics: string[];
  time: "all" | "fast" | "slow";
  onTimeChange: (value: Props["time"]) => void;
  confidence: "all" | "false-belief" | "lucky-guess";
  onConfidenceChange: (value: Props["confidence"]) => void;
  markedOnly: boolean;
  onMarkedOnlyChange: (value: boolean) => void;
};

export function SimuladoReviewFilters(props: Props) {
  return <div className="flex flex-wrap gap-2">
    <select aria-label="Filtrar por resultado" value={props.outcome} onChange={(event) => props.onOutcomeChange(event.target.value as Props["outcome"])} className="border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-mono text-xs">
      <option value="all">Todas</option><option value="correct">Certas</option><option value="wrong">Erradas</option>
    </select>
    <select aria-label="Filtrar por área" value={props.topic} onChange={(event) => props.onTopicChange(event.target.value)} className="border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-mono text-xs">
      <option value="all">Todas as áreas</option>{props.topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
    </select>
    <select aria-label="Filtrar por tempo" value={props.time} onChange={(event) => props.onTimeChange(event.target.value as Props["time"])} className="border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-mono text-xs">
      <option value="all">Qualquer tempo</option><option value="fast">Rápidas (&lt; 50% da média)</option><option value="slow">Demoradas (&gt; 150% da média)</option>
    </select>
    <select aria-label="Filtrar por confiança" value={props.confidence} onChange={(event) => props.onConfidenceChange(event.target.value as Props["confidence"])} className="border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-mono text-xs">
      <option value="all">Todas as confianças</option><option value="false-belief">Alta confiança + errou</option><option value="lucky-guess">Baixa confiança + acertou</option>
    </select>
    <label className="flex items-center gap-2 border border-[var(--pixel-border)] px-3 py-2 font-mono text-xs"><input type="checkbox" checked={props.markedOnly} onChange={(event) => props.onMarkedOnlyChange(event.target.checked)} />Marcadas para revisão</label>
  </div>;
}
