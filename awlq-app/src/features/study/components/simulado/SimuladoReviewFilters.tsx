type Props = {
  outcome: "all" | "correct" | "partial" | "wrong";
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
  const selectClass = "w-full border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-mono text-xs";
  const labelClass = "mb-1 block font-mono text-[9px] uppercase text-[var(--pixel-subtext)]";
  return <div className="space-y-3">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <label className="block"><span className={labelClass}>Resultado</span><select aria-label="Filtrar por resultado" value={props.outcome} onChange={(event) => props.onOutcomeChange(event.target.value as Props["outcome"])} className={selectClass}>
      <option value="all">Todas</option><option value="correct">Certas</option><option value="partial">Parciais</option><option value="wrong">Erradas</option>
    </select></label>
    <label className="block"><span className={labelClass}>Tópico</span><select aria-label="Filtrar por área" value={props.topic} onChange={(event) => props.onTopicChange(event.target.value)} className={selectClass}>
      <option value="all">Todas as áreas</option>{props.topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
    </select></label>
    <label className="block"><span className={labelClass}>Tempo</span><select aria-label="Filtrar por tempo" value={props.time} onChange={(event) => props.onTimeChange(event.target.value as Props["time"])} className={selectClass}>
      <option value="all">Qualquer tempo</option><option value="fast">Rápidas (&lt; 50% da média)</option><option value="slow">Demoradas (&gt; 150% da média)</option>
    </select></label>
    <label className="block"><span className={labelClass}>Confiança</span><select aria-label="Filtrar por confiança" value={props.confidence} onChange={(event) => props.onConfidenceChange(event.target.value as Props["confidence"])} className={selectClass}>
      <option value="all">Todas as confianças</option><option value="false-belief">Alta confiança + errou</option><option value="lucky-guess">Baixa confiança + acertou</option>
    </select></label>
    </div>
    <label className="flex w-fit items-center gap-2 border border-[var(--pixel-border)] px-3 py-2 font-mono text-xs"><input type="checkbox" checked={props.markedOnly} onChange={(event) => props.onMarkedOnlyChange(event.target.checked)} />Marcadas para revisão</label>
  </div>;
}
