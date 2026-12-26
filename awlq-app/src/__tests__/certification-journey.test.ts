/**
 * getOrCreateActiveJourney must dedupe by certification preset the same way
 * startNewJourney does. Without this, the first lazily-triggered activity
 * write after a preset switch forks a second, empty journey instead of
 * reopening the archived one for that same certification (observed live as
 * duplicate "AWS Certified Cloud Practitioner (CLF-C02)" entries in
 * "Jornadas anteriores", one of them always empty).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockPrisma } = vi.hoisted(() => {
  const mockPrisma = {
    certificationJourney: {
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
    },
    certificationPreset: {
      findUnique: vi.fn(),
    },
    userProfile: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn((cb: (tx: typeof mockPrisma) => unknown) => cb(mockPrisma)),
  };
  return { mockPrisma };
});

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

import { getOrCreateActiveJourney, startNewJourney } from "@/lib/certification-journey";

describe("getOrCreateActiveJourney", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reopens an archived journey for the profile's current preset instead of creating a duplicate", async () => {
    mockPrisma.certificationJourney.findFirst
      .mockResolvedValueOnce(null) // getActiveJourney: no ACTIVE journey
      .mockResolvedValueOnce(null) // re-check inside the transaction
      .mockResolvedValueOnce({ id: "archived-clf-c02", status: "ARCHIVED" }); // existingForPreset match
    mockPrisma.userProfile.findUnique.mockResolvedValue({
      certificationPresetId: "preset-clf-c02",
      certification: "AWS Certified Cloud Practitioner (CLF-C02)",
    });
    mockPrisma.certificationPreset.findUnique.mockResolvedValue({ code: "CLF-C02" });
    mockPrisma.certificationJourney.update.mockResolvedValue({
      id: "archived-clf-c02",
      status: "ACTIVE",
    });

    const result = await getOrCreateActiveJourney("user-1");

    expect(mockPrisma.certificationJourney.create).not.toHaveBeenCalled();
    expect(mockPrisma.certificationJourney.update).toHaveBeenCalledWith({
      where: { id: "archived-clf-c02" },
      data: {
        status: "ACTIVE",
        startedAt: expect.any(Date),
        endedAt: null,
        certificationPresetId: "preset-clf-c02",
        certificationLabel: "AWS Certified Cloud Practitioner (CLF-C02)",
      },
    });
    expect(result).toEqual({ id: "archived-clf-c02", status: "ACTIVE" });
  });

  it("creates a new journey when no journey exists yet for the current preset", async () => {
    mockPrisma.certificationJourney.findFirst
      .mockResolvedValueOnce(null) // getActiveJourney
      .mockResolvedValueOnce(null) // re-check inside transaction
      .mockResolvedValueOnce(null); // no existing journey for this preset
    mockPrisma.userProfile.findUnique.mockResolvedValue({
      certificationPresetId: "preset-dva-c03",
      certification: "AWS Certified Developer - Associate (DVA-C03)",
    });
    mockPrisma.certificationPreset.findUnique.mockResolvedValue({ code: "DVA-C03" });
    mockPrisma.certificationJourney.create.mockResolvedValue({ id: "new-journey" });

    const result = await getOrCreateActiveJourney("user-1");

    expect(mockPrisma.certificationJourney.update).not.toHaveBeenCalled();
    expect(mockPrisma.certificationJourney.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        certificationPresetId: "preset-dva-c03",
        certificationLabel: "AWS Certified Developer - Associate (DVA-C03)",
      },
    });
    expect(result).toEqual({ id: "new-journey" });
  });
});

describe("startNewJourney", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("continues the SOA-C02 journey when the user moves to SOA-C03", async () => {
    const label = "AWS Certified CloudOps Engineer - Associate (SOA-C03)";
    mockPrisma.certificationPreset.findUnique.mockResolvedValue({ code: "SOA-C03" });
    mockPrisma.certificationJourney.findFirst.mockResolvedValue({ id: "journey-soa-c02" });
    mockPrisma.certificationJourney.update.mockResolvedValue({
      id: "journey-soa-c02",
      status: "ACTIVE",
    });

    const result = await startNewJourney("user-1", {
      certificationPresetId: "preset-soa-c03",
      certificationLabel: label,
    });

    expect(mockPrisma.certificationJourney.findFirst).toHaveBeenCalledWith({
      where: { userId: "user-1", certificationPreset: { code: { in: ["SOA-C03", "SOA-C02"] } } },
      orderBy: { startedAt: "desc" },
    });
    expect(mockPrisma.certificationJourney.create).not.toHaveBeenCalled();
    expect(mockPrisma.certificationJourney.update).toHaveBeenCalledWith({
      where: { id: "journey-soa-c02" },
      data: {
        status: "ACTIVE",
        startedAt: expect.any(Date),
        endedAt: null,
        certificationPresetId: "preset-soa-c03",
        certificationLabel: label,
      },
    });
    expect(result.id).toBe("journey-soa-c02");
  });
});
