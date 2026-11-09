// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LoginScreen } from "@/features/auth/screens/LoginScreen";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), social: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("next/link", () => ({ default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a> }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signIn: { email: vi.fn(), social: mocks.social }, signOut: vi.fn() } }));
vi.mock("@/components/ui/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/ui/tooltip", () => ({ Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>, TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>, TooltipContent: () => null }));

import { authClient } from "@/lib/auth-client";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/login");
});

describe("LoginScreen social return target", () => {
  it("passes a safe from query target to social login", () => {
    window.history.replaceState({}, "", "/login?from=%2Fprofile");
    mocks.social.mockResolvedValue({ error: null });
    render(<LoginScreen />);

    fireEvent.click(screen.getByRole("button", { name: /google/i }));

    expect(mocks.social).toHaveBeenCalledWith({ provider: "google", callbackURL: "/profile" });
  });
});
