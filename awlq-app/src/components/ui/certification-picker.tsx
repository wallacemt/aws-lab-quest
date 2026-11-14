"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type CertificationChoice = {
  id: string;
  code: string;
  name: string;
  examMinutes?: number | null;
  passingScorePercent?: number | null;
  badgeImageUrl?: string | null;
};

type Props = {
  certifications: CertificationChoice[];
  value: string;
  onChange: (value: string) => void;
  valueField?: "id" | "code";
  placeholder?: string;
  emptyLabel?: string;
  className?: string;
  disabled?: boolean;
  name?: string;
};

export function CertificationPicker({ certifications, value, onChange, valueField = "id", placeholder = "Selecionar certificação", emptyLabel, className, disabled, name }: Props) {
  const [open, setOpen] = useState(false);
  const selected = certifications.find((certification) => certification[valueField] === value);
  const card = (certification: CertificationChoice) => (
    <span className="flex min-w-0 items-center gap-3 text-left">
      {certification.badgeImageUrl ? <Image src={certification.badgeImageUrl} alt="" width={40} height={40} unoptimized className="h-10 w-10 shrink-0 object-contain" /> : <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center border border-[var(--pixel-border)] bg-[var(--pixel-muted)] text-xl">🎓</span>}
      <span className="min-w-0">
        <span className="block truncate font-mono text-xs font-bold text-[var(--pixel-text)]">{certification.name} <span className="text-[var(--pixel-subtext)]">({certification.code})</span></span>
        <span className="mt-1 block font-mono text-[10px] text-[var(--pixel-subtext)]">Nota mínima: {certification.passingScorePercent ?? 70}% · Duração: {certification.examMinutes ?? 90} min</span>
      </span>
    </span>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger disabled={disabled} aria-label={selected ? `Certificação: ${selected.name}` : placeholder} aria-haspopup="listbox" className={cn("flex min-h-12 w-full items-center justify-between gap-3 border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-accent)] disabled:opacity-50", className)}>
        {selected ? card(selected) : <span className="text-sm text-[var(--pixel-subtext)]">{placeholder}</span>}
        <ChevronDown aria-hidden="true" size={16} className="shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" role="listbox" className="max-h-80 w-[var(--radix-popover-trigger-width)] overflow-y-auto border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] p-1">
        {emptyLabel && <button type="button" role="option" aria-selected={!value} onClick={() => { onChange(""); setOpen(false); }} className="w-full border-b border-[var(--pixel-border)] px-3 py-2 text-left font-mono text-xs text-[var(--pixel-subtext)] hover:bg-[var(--pixel-muted)]">{emptyLabel}</button>}
        {certifications.map((certification) => (
          <button key={certification.id} type="button" role="option" aria-selected={certification[valueField] === value} onClick={() => { onChange(certification[valueField]); setOpen(false); }} className="w-full border-b border-[var(--pixel-border)] px-3 py-2 last:border-b-0 hover:bg-[var(--pixel-muted)]">
            {card(certification)}
          </button>
        ))}
      </PopoverContent>
      {name && <input type="hidden" name={name} value={value} />}
    </Popover>
  );
}
