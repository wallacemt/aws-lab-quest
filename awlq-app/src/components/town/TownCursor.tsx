"use client";

import Script from "next/script";
import "./cursor.css";

type QuestCursor = { init: (options: { baseUrl: string }) => unknown };

/** Cursor da cidade. Elementos com `aria-busy="true"` mostram o cursor de espera. */
export function TownCursor() {
  return (
    <Script
      src="/town/cursor/aws-quest-cursor.js"
      strategy="afterInteractive"
      onReady={() => {
        const { AwsQuestCursor } = window as Window & { AwsQuestCursor?: QuestCursor };
        AwsQuestCursor?.init({ baseUrl: "/town/cursor/assets/" });
      }}
    />
  );
}
