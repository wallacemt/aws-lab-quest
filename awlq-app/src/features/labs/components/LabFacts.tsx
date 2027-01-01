import { Clock, Coins, Signal, Sparkles } from "lucide-react";
import type { LabDifficulty } from "@prisma/client";
import { formatLabDuration, getLabXp, LAB_CERTIFICATIONS, LAB_DIFFICULTY_LABEL } from "../lib/labs";
import "../labs.css";

type LabFactsProps = {
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  estimatedCost: string;
  stepCount: number;
};

export function LabFacts({
  difficulty,
  estimatedMinutes,
  estimatedCost,
  stepCount,
}: LabFactsProps) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Resumo do lab">
      <li className="lab-chip">
        <Signal size={15} aria-hidden="true" /> {LAB_DIFFICULTY_LABEL[difficulty]}
      </li>
      <li className="lab-chip">
        <Clock size={15} aria-hidden="true" /> {formatLabDuration(estimatedMinutes)}
      </li>
      <li className="lab-chip">
        <Coins size={15} aria-hidden="true" /> {estimatedCost}
      </li>
      <li className="lab-chip">
        <Sparkles size={15} aria-hidden="true" /> {getLabXp(difficulty, stepCount)} XP
      </li>
    </ul>
  );
}

export function LabCertifications({ codes }: { codes: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Certificações">
      {codes.map((code) => (
        <li
          key={code}
          className="lab-chip"
          data-tone="cert"
          title={LAB_CERTIFICATIONS[code as keyof typeof LAB_CERTIFICATIONS]}
        >
          {code}
        </li>
      ))}
    </ul>
  );
}
