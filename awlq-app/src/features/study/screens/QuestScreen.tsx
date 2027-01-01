"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layout/AppLayout";
import { Nimbo } from "@/components/town/Nimbo";
import { CelebrationScreen } from "@/components/ui/celebration-screen";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { TasksBoard } from "@/components/ui/tasks-board";
import { XPPanel } from "@/components/ui/xp-panel";
import { useProgressNotifications } from "@/features/study/components/notifications/useProgressNotifications";
import { useQuest } from "@/hooks/useQuest";
import { useUserProfile } from "@/hooks/useUserProfile";

export function QuestScreen() {
  const router = useRouter();
  const { profile, hydrated: userHydrated, refreshTotalXp } = useUserProfile();
  const notifyProgress = useProgressNotifications();
  const [xpSyncedQuestId, setXpSyncedQuestId] = useState<string | null>(null);
  const {
    activeQuest,
    hydrated: questHydrated,
    xp,
    completedCount,
    toggleTask,
    finishQuest,
    clearActiveQuest,
  } = useQuest();

  const allDone = Boolean(
    activeQuest?.tasks.length && activeQuest.tasks.every((task) => task.completed),
  );

  useEffect(() => {
    if (userHydrated && questHydrated && !activeQuest) {
      router.replace("/home");
    }
  }, [activeQuest, questHydrated, router, userHydrated]);

  useEffect(() => {
    const completedQuestId = activeQuest?.completed ? activeQuest.startedAt : null;
    if (!completedQuestId || completedQuestId === xpSyncedQuestId) {
      return;
    }

    void refreshTotalXp().finally(() => setXpSyncedQuestId(completedQuestId));
  }, [activeQuest?.completed, activeQuest?.startedAt, refreshTotalXp, xpSyncedQuestId]);

  if (!activeQuest) return null;

  return (
    <AppLayout xp={activeQuest.completed ? 0 : xp} credits creditsCompact>
      <main className="mx-auto grid w-full max-w-[1600px] gap-6 px-4 py-8 xl:grid-cols-[420px_minmax(0,1fr)] xl:px-8">
        <h1 className="xl:col-span-2">{activeQuest.title}</h1>
        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <XPPanel xp={profile.totalXp ?? 0} />
        </div>
        <TasksBoard
          tasks={activeQuest.tasks}
          completedCount={completedCount}
          onToggle={toggleTask}
        />
      </main>

      {allDone && !activeQuest.completed && (
        <div role="status" className="sticky bottom-24 z-20 mx-auto w-[min(100%-2rem,40rem)]">
          <PixelCard className="flex flex-wrap items-center gap-4">
            <Nimbo pose="cheer" size={72} />
            <p className="flex-1 basis-48 text-lg">Todas as missões estão feitas.</p>
            <PixelButton onClick={() => finishQuest(profile, notifyProgress)}>
              Concluir e ganhar XP
            </PixelButton>
          </PixelCard>
        </div>
      )}

      <CelebrationScreen
        open={Boolean(activeQuest.completed)}
        xp={xp}
        theme={activeQuest.theme}
        onDoAnotherLab={() => {
          clearActiveQuest();
          router.push("/lab");
        }}
        onBackHome={() => {
          clearActiveQuest();
          router.push("/home");
        }}
      />
    </AppLayout>
  );
}
