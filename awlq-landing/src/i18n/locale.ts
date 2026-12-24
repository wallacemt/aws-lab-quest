export const languages = ["pt-BR", "en", "es"] as const;
export type Locale = (typeof languages)[number];

const portugueseZones = new Set([
  "Europe/Lisbon",
  "Atlantic/Madeira",
  "Atlantic/Azores",
  "America/Sao_Paulo",
  "America/Araguaina",
  "America/Bahia",
  "America/Belem",
  "America/Boa_Vista",
  "America/Campo_Grande",
  "America/Cuiaba",
  "America/Eirunepe",
  "America/Fortaleza",
  "America/Maceio",
  "America/Manaus",
  "America/Noronha",
  "America/Porto_Velho",
  "America/Recife",
  "America/Rio_Branco",
  "America/Santarem",
]);
const spanishZones = new Set([
  "Europe/Madrid",
  "Africa/Ceuta",
  "Atlantic/Canary",
  "America/Buenos_Aires",
  "America/Mexico_City",
  "America/Cancun",
  "America/Merida",
  "America/Monterrey",
  "America/Chihuahua",
  "America/Mazatlan",
  "America/Hermosillo",
  "America/Tijuana",
  "America/Ciudad_Juarez",
  "America/Bahia_Banderas",
  "America/Ojinaga",
  "America/Matamoros",
  "America/Bogota",
  "America/Lima",
  "America/Santiago",
  "America/Caracas",
  "America/Guayaquil",
  "America/La_Paz",
  "America/Asuncion",
  "America/Montevideo",
  "America/Havana",
  "America/Panama",
  "America/Costa_Rica",
  "America/Guatemala",
  "America/El_Salvador",
  "America/Tegucigalpa",
  "America/Managua",
  "America/Santo_Domingo",
  "America/Puerto_Rico",
]);

function supported(value?: string | null): Locale | undefined {
  const language = value?.trim().toLowerCase().split(/[-_]/)[0];
  return language === "pt"
    ? "pt-BR"
    : language === "en" || language === "es"
      ? language
      : undefined;
}

export function detectLocale(
  saved: string | null,
  preferences: readonly string[],
  timeZone = "",
): Locale {
  const preferred = supported(saved) ?? preferences.map(supported).find(Boolean);
  if (preferred) return preferred;
  if (portugueseZones.has(timeZone)) return "pt-BR";
  if (spanishZones.has(timeZone) || timeZone.startsWith("America/Argentina/")) return "es";
  return "en";
}
