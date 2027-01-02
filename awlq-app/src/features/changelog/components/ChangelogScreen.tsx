"use client";

import { useEffect, useState } from "react";
import type { ComponentProps } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PixelCard } from "@/components/ui/pixel-card";
import { ChangelogList } from "./ChangelogList";
import { APP_VERSION } from "@/lib/app-version";

type Release = ComponentProps<typeof ChangelogList>["releases"][number];

export function ChangelogScreen() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void Promise.all([
      fetch("/api/changelog")
        .then((r) => r.json())
        .then((d) => setReleases(d.releases ?? [])),
      fetch("/api/user/privacy-settings")
        .then((r) => r.json())
        .then((d) => setEnabled(Boolean(d.notifyProductUpdateEmails))),
      fetch("/api/changelog", { method: "POST" }),
    ]).finally(() => setLoading(false));
  }, []);
  async function updatePreference(value: boolean) {
    setEnabled(value);
    setSaving(true);
    try {
      const response = await fetch("/api/user/privacy-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notifyProductUpdateEmails: value }),
      });
      if (!response.ok) setEnabled(!value);
    } catch {
      setEnabled(!value);
    } finally {
      setSaving(false);
    }
  }
  return (
    <AppLayout>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <PixelCard>
          <h1 className="font-mono text-sm uppercase text-[var(--pixel-primary)]">Novidades</h1>
          <p className="mt-1 font-reading text-sm text-[var(--pixel-subtext)]">
            Atualizações e melhorias do AWS Lab Quest.
          </p>
        </PixelCard>
        <PixelCard>
          <label className="flex items-center justify-between gap-4 font-reading text-sm text-[var(--pixel-text)]">
            <span>Receber novidades por e-mail</span>
            <input
              type="checkbox"
              checked={enabled}
              disabled={saving || loading}
              onChange={(event) => void updatePreference(event.target.checked)}
            />
          </label>
        </PixelCard>
        {loading ? (
          <PixelCard>
            <p className="text-center font-mono text-xs">Carregando novidades...</p>
          </PixelCard>
        ) : (
          <ChangelogList releases={releases} />
        )}
        <footer className="text-center font-reading text-xs text-[var(--pixel-subtext)]">
          v{APP_VERSION}
        </footer>
      </main>
    </AppLayout>
  );
}
