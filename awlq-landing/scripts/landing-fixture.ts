import { fallback } from "../src/data/fallback";
import type { LandingData } from "../src/services/landing-api";

const levels = ["Recruta", "Cadete", "Explorador", "Especialista", "Guardião AWS", "Lendário"];
const thresholds = [0, 1500, 4500, 12000, 28000, 60000];
const tones = ["base", "base-mid", "mid", "mid-top", "top", "legendary"];

// Dados sintéticos usados exclusivamente nas verificações.
export function fixture(port = 4176): LandingData {
  return {
    ...fallback,
    version: "2.3.4",
    stats: { questions: 12345, simulados: 42, users: 216, certifications: 3 },
    certifications: [
      {
        code: "CLF-C02",
        name: "AWS Certified Cloud Practitioner",
        examLevel: "foundational",
        badgeImageUrl: `http://127.0.0.1:${port}/badge.png`,
      },
      {
        code: "SAA-C03",
        name: "AWS Certified Solutions Architect – Associate",
        examLevel: "associate",
        badgeImageUrl: "/art/stats/certificacoes.png",
      },
      {
        code: "DOP-C02",
        name: "AWS Certified DevOps Engineer – Professional",
        examLevel: "professional",
        badgeImageUrl: null,
      },
    ],
    levels: levels.map((name, index) => ({
      number: index + 1,
      name,
      min: thresholds[index],
      max: thresholds[index + 1] ?? null,
      tone: tones[index],
      description: "",
      imageUrl: null,
    })),
    achievements: [
      {
        code: "first_lab",
        name: "Primeiro Passo",
        description: "Concluir seu primeiro lab.",
        rarity: "common",
        imageUrl: null,
      },
    ],
    library: [],
    flashcards: [],
    changelog: [
      {
        version: "2.3.4",
        releasedAt: "2026-12-14T16:00:00Z",
        entries: [{ category: "feature", text: "Trilhas de exemplo." }],
      },
    ],
    reviews: [
      {
        id: "demo-a",
        name: "exemplo_nuvem",
        locale: "pt-BR",
        rating: 5,
        text: "Avaliação de teste: as trilhas ajudam a organizar o estudo.",
        featured: true,
        createdAt: "2026-12-13T14:00:00Z",
        avatarUrl: null,
      },
      {
        id: "demo-b",
        name: "example_bucket",
        locale: "en",
        rating: 5,
        text: "Test review: the exam questions are easy to revisit.",
        featured: false,
        createdAt: "2026-12-12T14:00:00Z",
        avatarUrl: null,
      },
      {
        id: "demo-c",
        name: "ejemplo_ruta",
        locale: "es",
        rating: 4,
        text: "Reseña de prueba: pude repasar con las tarjetas.",
        featured: false,
        createdAt: "2026-12-09T14:00:00Z",
        avatarUrl: null,
      },
      {
        id: "demo-d",
        name: "exemplo_quest",
        locale: "pt-BR",
        rating: 5,
        text: "Avaliação de teste: o simulador dá contexto para cada erro.",
        featured: false,
        createdAt: "2026-11-20T14:00:00Z",
        avatarUrl: null,
      },
    ],
    reviewsSummary: { count: 4, average: 4.8 },
  };
}
