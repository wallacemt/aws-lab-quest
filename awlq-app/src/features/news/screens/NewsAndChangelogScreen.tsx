"use client";

import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PixelCard } from "@/components/ui/pixel-card";
import { NewsList } from "@/features/news/components/NewsList";

type NewsItem = {
  id: string;
  title: string;
  url: string;
  summary: string | null;
  publishedAt: string | null;
  source: { name: string; category: string };
};
type NewsCategory = "all" | "cloud" | "devto";
const tabs: { value: NewsCategory; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "cloud", label: "AWS" },
  { value: "devto", label: "dev.to" },
];

export function NewsAndChangelogScreen() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [category, setCategory] = useState<NewsCategory>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    setLoading(true);
    setError(false);
    fetch(category === "all" ? "/api/news" : `/api/news?category=${category}`)
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = (await response.json()) as { items: NewsItem[] };
        setItems(data.items);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [category]);
  return (
    <AppLayout>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <PixelCard>
          <h1 className="font-mono text-sm uppercase text-[var(--pixel-primary)]">Notícias</h1>
          <p className="mt-1 font-reading text-sm text-[var(--pixel-subtext)]">
            Últimas notícias da AWS e da comunidade.
          </p>
        </PixelCard>
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setCategory(tab.value)}
              className={`border px-4 py-1.5 font-mono text-xs uppercase ${category === tab.value ? "border-[var(--pixel-primary)] text-[var(--pixel-primary)]" : "border-[var(--pixel-border)] text-[var(--pixel-subtext)]"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {loading ? (
          <PixelCard>
            <p className="text-center font-mono text-xs">Buscando notícias...</p>
          </PixelCard>
        ) : error ? (
          <PixelCard>
            <p className="font-mono text-xs text-red-400">Erro ao buscar notícias.</p>
          </PixelCard>
        ) : items.length ? (
          <NewsList items={items} />
        ) : (
          <PixelCard>
            <p className="text-center font-mono text-xs">Nenhuma notícia disponível.</p>
          </PixelCard>
        )}
      </main>
    </AppLayout>
  );
}
