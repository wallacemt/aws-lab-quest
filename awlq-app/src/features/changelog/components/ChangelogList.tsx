import { ReleaseCard } from "./ReleaseCard";

type Entry = {
  id: string;
  category: string;
  text: string;
};

type Release = {
  id: string;
  tagName: string;
  name: string | null;
  bodyMarkdown: string | null;
  adminSummary: string | null;
  highlight: boolean;
  releasedAt: string | null;
  entries: Entry[];
};

type Props = {
  releases: Release[];
};

export function ChangelogList({ releases }: Props) {
  if (releases.length === 0) {
    return (
      <div className="border border-[var(--pixel-border)] bg-[var(--pixel-card)] p-6 text-center">
        <p className="font-mono text-xs text-[var(--pixel-subtext)]">Nenhuma release publicada ainda.</p>
      </div>
    );
  }

  return (
    <div className="relative space-y-5 pl-5 before:absolute before:bottom-5 before:left-[7px] before:top-2 before:w-px before:bg-[var(--pixel-border)]">
      {releases.map((release) => (
        <div key={release.id} className="relative">
          <span className="absolute -left-5 top-6 h-3.5 w-3.5 border-2 border-[var(--pixel-primary)] bg-[var(--pixel-bg)]" />
          <ReleaseCard release={release} initiallyOpen={release.id === releases[0]?.id} />
        </div>
      ))}
    </div>
  );
}
