// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AdminUsersScreen } from "@/features/admin/screens/AdminUsersScreen";

const mocks = vi.hoisted(() => ({
  listAdminUsers: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/features/admin/services/admin-api", () => ({ listAdminUsers: mocks.listAdminUsers }));
vi.mock("@/features/admin/components/AdminUserEditModal", () => ({ AdminUserEditModal: () => null }));

const guest = { guestSessionId: "session-123", displayName: "Convidado-A1B2C3", lastSeen: "2026-11-09T12:00:00.000Z" };

function setup() {
  mocks.listAdminUsers.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0, totalPages: 1 });
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    return {
      ok: true,
      json: async () => url.includes("/api/admin/guests") ? { guests: [guest] } : { certifications: [] },
    };
  }));
  render(<AdminUsersScreen />);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("AdminUsersScreen guest rows", () => {
  it("shows guests in the users table by default without a details action", async () => {
    setup();
    await screen.findByText(guest.displayName);

    const row = screen.getByText(guest.displayName).closest("tr");
    expect(row).not.toBeNull();
    expect(within(row!).getByText("Convidado")).toBeTruthy();
    expect(within(row!).queryByRole("button", { name: "Detalhes" })).toBeNull();
    expect(screen.queryByText("Convidados online agora")).toBeNull();
  });

  it("hides guest rows while a user role filter is active", async () => {
    setup();
    await screen.findByText(guest.displayName);
    fireEvent.change(screen.getByDisplayValue("Todas as roles"), { target: { value: "admin" } });
    await waitFor(() => expect(screen.queryByText(guest.displayName)).toBeNull());
  });
});
