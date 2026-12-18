import type { Message } from "../i18n";

export const nimboSheets = {
  "attack": [6, 660, true],
  "cert": [8, 880, true],
  "cheer": [6, 660, true],
  "confused": [4, 440, false],
  "dance": [8, 880, false],
  "fear": [4, 440, false],
  "hit": [4, 440, true],
  "idle-blink": [6, 660, false],
  "jump": [6, 660, true],
  "launch": [6, 660, true],
  "levelup": [8, 880, true],
  "look": [5, 0, true],
  "point": [4, 440, false],
  "poke": [4, 440, true],
  "read": [6, 660, false],
  "run": [6, 660, false],
  "sad": [4, 440, false],
  "sleep": [6, 660, false],
  "talk": [6, 660, false],
  "think": [6, 660, false],
  "type": [6, 660, false],
  "wake": [6, 660, true],
  "walk": [6, 660, false],
  "wave": [4, 440, false],
  "yawn": [5, 550, true],
} satisfies Record<string, [columns: number, duration: number, once: boolean]>;

export type NimboPose = keyof typeof nimboSheets;

interface Chapter {
  id: string;
  title: Message;
  dialogue: Message;
  poses: readonly NimboPose[];
  level: number;
}

export const chapters: readonly Chapter[] = [
  { id: "inicio", title: "c1", dialogue: "d1", poses: ["sleep", "wake", "idle-blink", "wave"], level: 1 },
  { id: "certificacoes", title: "c2", dialogue: "d2", poses: ["walk", "think"], level: 2 },
  { id: "recursos", title: "c3", dialogue: "d3", poses: ["read", "type"], level: 3 },
  { id: "revisao", title: "c4", dialogue: "d4", poses: ["confused", "read"], level: 3 },
  { id: "mentor", title: "c5", dialogue: "d5", poses: ["think", "talk"], level: 4 },
  { id: "arena", title: "c6", dialogue: "d6", poses: ["fear", "attack"], level: 5 },
  { id: "ranking", title: "c7", dialogue: "d7", poses: ["dance", "levelup"], level: 6 },
  { id: "partida", title: "c8", dialogue: "d8", poses: ["cert", "cheer"], level: 6 },
];
