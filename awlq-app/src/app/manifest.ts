import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AWS Quest",
    short_name: "AWS Quest",
    description:
      "Gamificacao retro para laboratorios AWS com quests, badges, historico e leaderboard.",
    start_url: "/",
    display: "standalone",
    background_color: "#140b2e",
    theme_color: "#ff9900",
    lang: "pt-BR",
    icons: [
      {
        src: "/town/brand/lq-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
