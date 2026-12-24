// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { AppRouteShell } from "@/components/layout/AppRouteShell";
import { Header } from "@/components/layout/header";

const mocks = vi.hoisted(() => ({
  pathname: "/home",
  replace: vi.fn(),
  auth: {
    isAuthenticated: false,
    isPending: false,
    user: null as { name: string } | null,
    signOut: vi.fn(),
  },
  simActive: false,
  profile: {
    hydrated: true,
    isProfileComplete: true,
    profile: { role: "user", totalXp: 0, name: "" },
    avatarUrl: null,
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("next-themes", () => ({ useTheme: () => ({ theme: "light" }) }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/hooks/useUserProfile", () => ({ useUserProfile: () => mocks.profile }));
vi.mock("@/hooks/useOnlineUsers", () => ({ useOnlineUsers: () => ({ onlineCount: 1 }) }));
vi.mock("@/hooks/useSimulatedExam", () => ({
  useSimulatedExam: () => ({ isActive: mocks.simActive, remainingSeconds: 0, hydrated: true }),
}));
vi.mock("@/stores/adminModeStore", () => ({
  useAdminModeStore: () => ({ mode: "user", hydrated: true, hydrate: vi.fn(), setMode: vi.fn() }),
}));
vi.mock("@/stores/arenaBattleStore", () => ({
  useArenaBattleStore: (
    selector: (s: { session: null; endBattle: () => void; scenarioId: null }) => unknown,
  ) => selector({ session: null, endBattle: vi.fn(), scenarioId: null }),
}));
vi.mock("@/lib/onboarding", () => ({
  clearOnboardingStep: vi.fn(),
  getOnboardingStep: () => null,
}));
vi.mock("@/lib/arena-scenarios", () => ({ findArenaScenario: vi.fn() }));
vi.mock("@/features/arena/services/arena-api", () => ({ abandonBattle: vi.fn() }));
vi.mock("@/components/town/TownLoading", () => ({ default: () => <div /> }));
vi.mock("@/components/layout/AdminModePickerModal", () => ({ AdminModePickerModal: () => null }));
vi.mock("@/components/ui/bottom-nav", () => ({ default: () => null }));
vi.mock("@/components/ui/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/ui/font-size-control", () => ({ FontSizeControl: () => null }));
vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => <div onClick={onClick}>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuSeparator: () => null,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.pathname = "/home";
  mocks.simActive = false;
  mocks.auth = { isAuthenticated: false, isPending: false, user: null, signOut: vi.fn() };
  mocks.profile = {
    hydrated: true,
    isProfileComplete: true,
    profile: { role: "user", totalXp: 0, name: "" },
    avatarUrl: null,
  };
});

describe("guest auth entry points", () => {
  it("shows login without personal profile or XP controls to guests", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/login");
    expect(screen.queryByLabelText("Menu do usuario")).toBeNull();
    expect(screen.queryByText("XP Acumulado")).toBeNull();
  });

  it.each(["/profile", "/minha-conta", "/history", "/achievements/nivel"])(
    "redirects guest route %s to login",
    async (pathname) => {
      mocks.pathname = pathname;
      render(
        <AppRouteShell>
          <div>Conteúdo</div>
        </AppRouteShell>,
      );
      expect(screen.queryByText("Conteúdo")).toBeNull();
      await waitFor(() =>
        expect(mocks.replace).toHaveBeenCalledWith(`/login?from=${encodeURIComponent(pathname)}`),
      );
    },
  );

  it("keeps an unauthenticated user with a restored exam on login", async () => {
    mocks.pathname = "/login";
    mocks.simActive = true;
    render(
      <AppRouteShell>
        <div>Login</div>
      </AppRouteShell>,
    );
    await waitFor(() => expect(mocks.replace).not.toHaveBeenCalledWith("/simulado"));
  });

  it("redirects a guest with a restored exam from simulado to login", async () => {
    mocks.pathname = "/simulado";
    mocks.simActive = true;
    render(
      <AppRouteShell>
        <div>Conteúdo</div>
      </AppRouteShell>,
    );
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login?from=%2Fsimulado"));
    expect(mocks.replace).not.toHaveBeenCalledWith("/simulado");
  });

  it("keeps personal controls and avoids auth redirects for logged-in users", async () => {
    mocks.pathname = "/profile";
    mocks.auth = {
      isAuthenticated: true,
      isPending: false,
      user: { name: "Ana" },
      signOut: vi.fn(),
    };
    mocks.profile = { ...mocks.profile, profile: { role: "user", totalXp: 25, name: "Ana" } };
    render(<Header />);
    expect(screen.getByLabelText("Menu do usuario")).toBeTruthy();
    expect(screen.getByText("25")).toBeTruthy();
    render(
      <AppRouteShell>
        <div>Conteúdo</div>
      </AppRouteShell>,
    );
    await waitFor(() =>
      expect(mocks.replace).not.toHaveBeenCalledWith(expect.stringContaining("/login")),
    );
  });
});
