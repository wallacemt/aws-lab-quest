import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { NextStep } from "@/features/utils/home-places";
import { getLevel, getLevelProgressPercent } from "@/lib/levels";

type HomeBoardProps = {
  name: string;
  headline: string;
  loading: boolean;
  /** `undefined` quando não deu para carregar: melhor omitir do que mostrar 0. */
  totalXp: number | undefined;
  streakDays: number | null;
  /** `null` enquanto os dados do dia carregam. */
  steps: NextStep[] | null;
  /** Alguma consulta do dia falhou. */
  failed: boolean;
  onRetry: () => void;
};

/** Painel de boas-vindas: nível, XP, sequência e o que fazer agora. */
export function HomeBoard({
  name,
  headline,
  loading,
  totalXp,
  streakDays,
  steps,
  failed,
  onRetry,
}: HomeBoardProps) {
  return (
    <section className="home-board" aria-labelledby="home-title">
      <div className="home-hello">
        <p className="home-tag">Centro da cidade</p>
        <h1 id="home-title">{name ? `Olá, ${name}!` : "Olá!"}</h1>
        <p className="home-lead">{headline}</p>
        {loading && <span className="home-bone" />}
        {!loading && totalXp !== undefined && <LevelMeter xp={totalXp} />}
        {streakDays !== null && (
          <p className="home-stat">
            <Image src="/town/sprites/icon-streak.webp" alt="" width={32} height={32} />
            {streakDays > 0
              ? `${streakDays} ${streakDays === 1 ? "dia" : "dias"} de sequência`
              : "Estude hoje para começar uma sequência"}
          </p>
        )}
        {failed && (
          <p className="home-hint" role="status">
            Não deu para carregar tudo de hoje.{" "}
            <button type="button" className="home-retry" onClick={onRetry}>
              Tentar de novo
            </button>
          </p>
        )}
      </div>
      {steps?.length !== 0 && (
        <div className="home-steps" aria-busy={steps === null}>
          <h2>Próximos passos</h2>
          <ol>
            {steps === null
              ? [0, 1, 2].map((item) => (
                  <li key={item}>
                    <span className="home-bone" />
                  </li>
                ))
              : steps.map(({ id, title, reason }, index) => (
                  <li key={id}>
                    <Link href={`/${id}`} className="home-step" data-first={index === 0}>
                      <span>
                        <strong>{title}</strong>
                        {reason}
                      </span>
                      <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
          </ol>
        </div>
      )}
    </section>
  );
}

function LevelMeter({ xp }: { xp: number }) {
  const level = getLevel(xp);
  const progress = Math.round(getLevelProgressPercent(xp));
  const isMax = level.tone === "legendary";
  return (
    <div className="home-level">
      <p className="home-stat">
        <Image src="/town/sprites/icon-xp.webp" alt="" width={32} height={32} />
        Nível {level.number}, {level.name}
        <span>{xp.toLocaleString("pt-BR")} XP</span>
      </p>
      <div
        className="home-meter"
        role="progressbar"
        aria-label="Progresso até o próximo nível"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="home-hint">
        {isMax
          ? "Nível máximo alcançado."
          : `Faltam ${(level.max - xp).toLocaleString("pt-BR")} XP para o próximo nível.`}
      </p>
    </div>
  );
}
