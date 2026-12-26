import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    certificationPreset: { findMany: vi.fn(), upsert: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/cache", () => ({
  cacheGetOrSet: vi.fn(),
  cacheDel: vi.fn(),
  CACHE_KEYS: {},
  CACHE_TTL: {},
}));

import {
  CERT_WELCOME_MESSAGES,
  getCertWelcomeHeadline,
} from "@/features/utils/data/cert-welcome-messages";
import {
  AWS_CERTIFICATION_PRESETS,
  getCurrentCertificationCode,
  getEquivalentCertificationCodes,
  inferCertificationCode,
} from "@/lib/certification-presets";
import {
  ensureCertificationPresets,
  findCertificationPresetByCode,
} from "@/lib/certification-service";

const REPLACED = [
  ["SAP-C02", "SAP-C03"],
  ["DVA-C02", "DVA-C03"],
  ["SOA-C02", "SOA-C03"],
  ["SCS-C02", "SCS-C03"],
];

const createdCodes = () =>
  mockPrisma.certificationPreset.upsert.mock.calls.map(([args]) => args.create.code);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("certification codes", () => {
  it.each(REPLACED)("replaces %s with %s", (oldCode, newCode) => {
    const codes = AWS_CERTIFICATION_PRESETS.map(({ code }) => code);
    expect(codes).toContain(newCode);
    expect(codes).not.toContain(oldCode);
    expect(getCurrentCertificationCode(oldCode)).toBe(newCode);
    expect(getEquivalentCertificationCodes(oldCode)).toEqual([newCode, oldCode]);
    expect(getEquivalentCertificationCodes(newCode)).toEqual([newCode, oldCode]);
  });

  it("leaves codes without a replacement alone", () => {
    expect(getEquivalentCertificationCodes("SAA-C03")).toEqual(["SAA-C03"]);
  });

  it.each([
    ["AWS Certified SysOps Administrator - Associate (SOA-C02)", "SOA-C03"],
    ["AWS Certified CloudOps Engineer - Associate", "SOA-C03"],
    ["AWS Certified Solutions Architect - Professional (SAP-C02)", "SAP-C03"],
  ])("infers the current code from %s", (label, code) => {
    expect(inferCertificationCode(label)).toBe(code);
  });

  it("keeps the themed headline for users still on a superseded code", () => {
    const theme = CERT_WELCOME_MESSAGES.find(({ code }) => code === "SAP-C03");
    expect(theme?.headlines).toContain(getCertWelcomeHeadline("SAP-C02"));
  });
});

describe("ensureCertificationPresets", () => {
  it("creates the current codes in an empty database", async () => {
    mockPrisma.certificationPreset.findMany.mockResolvedValue([]);
    await ensureCertificationPresets();
    expect(createdCodes()).toEqual(AWS_CERTIFICATION_PRESETS.map(({ code }) => code));
  });

  it("does not create a second row next to a superseded version", async () => {
    mockPrisma.certificationPreset.findMany.mockResolvedValue([
      { code: "SAP-C02" },
      { code: "SOA-C03" },
    ]);
    await ensureCertificationPresets();
    expect(createdCodes()).not.toContain("SAP-C03");
    expect(createdCodes()).not.toContain("SOA-C03");
    expect(createdCodes()).toContain("DVA-C03");
  });
});

describe("findCertificationPresetByCode", () => {
  it("resolves a superseded code to the renamed row", async () => {
    mockPrisma.certificationPreset.findMany.mockResolvedValue([{ id: "sap", code: "SAP-C03" }]);
    await expect(findCertificationPresetByCode("SAP-C02")).resolves.toMatchObject({ id: "sap" });
  });

  it("prefers the exact code when both versions exist", async () => {
    mockPrisma.certificationPreset.findMany.mockResolvedValue([
      { id: "new", code: "SOA-C03" },
      { id: "old", code: "SOA-C02" },
    ]);
    await expect(findCertificationPresetByCode("SOA-C02")).resolves.toMatchObject({ id: "old" });
  });

  it("returns null when no version exists", async () => {
    mockPrisma.certificationPreset.findMany.mockResolvedValue([]);
    await expect(findCertificationPresetByCode("XXX-C01")).resolves.toBeNull();
  });
});
