import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  handler: undefined as undefined | ((job: { data: { manual?: boolean } }) => Promise<void>),
  upsert: vi.fn(),
  findMany: vi.fn(),
  updateMany: vi.fn(),
  userFindMany: vi.fn(),
  sendEmail: vi.fn(),
}));
vi.mock("bullmq", () => ({
  Worker: class {
    constructor(_name: string, handler: typeof mocks.handler) {
      mocks.handler = handler;
    }
  },
}));
vi.mock("../queues/index.js", () => ({ connection: {}, ChangelogFetchJobData: {} }));
vi.mock("../prisma.js", () => ({
  prisma: {
    changelogRelease: {
      upsert: mocks.upsert,
      findMany: mocks.findMany,
      updateMany: mocks.updateMany,
    },
    user: { findMany: mocks.userFindMany },
  },
}));
vi.mock("../services/email.js", () => ({ sendEmail: mocks.sendEmail }));
vi.mock("../config.js", () => ({ config: { app: { url: "https://app.test" } } }));
vi.mock("../shared/logger.js", () => ({ logger: { info: vi.fn(), warn: vi.fn() } }));
import { createChangelogFetchWorker } from "../workers/changelog-fetch.worker.js";

describe("changelog-fetch email idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createChangelogFetchWorker();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          json: async () => [
            { id: 1, tag_name: "v1", name: "Release", body: "Update", published_at: "2027-01-01" },
          ],
        }),
    );
  });
  it("does not send historic releases; only rows without emailedAt are considered", async () => {
    mocks.findMany.mockResolvedValue([]);
    await mocks.handler!({ data: {} });
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { published: true, emailedAt: null } }),
    );
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
  it("does not resend a release already claimed by another run", async () => {
    mocks.findMany.mockResolvedValue([{ id: "r1", name: "Release", tagName: "v1" }]);
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await mocks.handler!({ data: {} });
    expect(mocks.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
});
