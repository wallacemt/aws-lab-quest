import { prisma } from "@/lib/prisma";
import {
  AWS_CERTIFICATION_PRESETS,
  getEquivalentCertificationCodes,
} from "@/lib/certification-presets";
import { cacheGetOrSet, cacheDel, CACHE_KEYS, CACHE_TTL } from "@/lib/cache";

// Seeds certifications from the hardcoded list on first run only — the `update`
// branch is a no-op so an existing row is never touched. Admin edits made via
// /admin/certificacoes (name, description, examMinutes, active, displayOrder)
// are the source of truth after that; re-applying the seed values here on every
// cache miss would silently revert them.
//
// A preset whose superseded version is still in the database is skipped: creating
// it would put an empty SAP-C03 next to the SAP-C02 that holds the questions and
// users. That row must be renamed in place, see docs/atualizacao-codigos-certificacao.md.
export async function ensureCertificationPresets() {
  const existing = await prisma.certificationPreset.findMany({ select: { code: true } });
  const existingCodes = new Set(existing.map(({ code }) => code));
  const missing = AWS_CERTIFICATION_PRESETS.filter(
    (preset) =>
      !getEquivalentCertificationCodes(preset.code).some((code) => existingCodes.has(code)),
  );
  if (missing.length === 0) return;

  await prisma.$transaction(
    missing.map((preset) =>
      prisma.certificationPreset.upsert({
        where: { code: preset.code },
        create: {
          code: preset.code,
          name: preset.name,
          description: preset.description,
          displayOrder: preset.displayOrder,
          examMinutes: preset.examMinutes ?? 90,
          active: true,
        },
        update: {},
      }),
    ),
  );
}

/**
 * Resolves a preset by code, accepting any version of the same certification.
 * The exact code wins, then the current version, so a client still holding a
 * superseded code keeps working after the row is renamed.
 */
export async function findCertificationPresetByCode(code: string) {
  const equivalentCodes = getEquivalentCertificationCodes(code);
  const presets = await prisma.certificationPreset.findMany({
    where: { code: { in: equivalentCodes } },
    select: { id: true, code: true, name: true, passingScorePercent: true },
  });
  return (
    [code, ...equivalentCodes]
      .map((candidate) => presets.find((preset) => preset.code === candidate))
      .find((preset) => preset !== undefined) ?? null
  );
}

export async function listActiveCertificationPresets() {
  return cacheGetOrSet(
    CACHE_KEYS.certifications(),
    async () => {
      await ensureCertificationPresets();
      return prisma.certificationPreset.findMany({
        where: { active: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      });
    },
    CACHE_TTL.CERTIFICATIONS,
  );
}

export async function invalidateCertificationsCache(): Promise<void> {
  await cacheDel(CACHE_KEYS.certifications());
}
