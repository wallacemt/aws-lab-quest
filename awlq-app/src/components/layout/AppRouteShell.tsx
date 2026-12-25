"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useSimulatedExam } from "@/hooks/useSimulatedExam";
import { useUserProfile } from "@/hooks/useUserProfile";
import { clearOnboardingStep, getOnboardingStep } from "@/lib/onboarding";
import { useAdminModeStore } from "@/stores/adminModeStore";
import { useArenaBattleStore } from "@/stores/arenaBattleStore";
import { findArenaScenario } from "@/lib/arena-scenarios";
import { abandonBattle } from "@/features/arena/services/arena-api";

import type { HomeConfig } from "@/app/api/admin/home-config/route";
import { APP_VERSION } from "@/lib/app-version";
import BottomNav from "../ui/bottom-nav";
import TownLoading from "@/components/town/TownLoading";
import { Header } from "@/components/layout/header";
import { AppSky } from "@/components/layout/AppSky";
import { getAppPlace } from "@/components/layout/app-places";
import { PlaceCover } from "@/components/layout/PlaceCover";
import { PixelDialog } from "@/components/ui/pixel-dialog";
import "@/components/layout/shell.css";
import { PixelButton } from "@/components/ui/pixel-button";
import { AdminModePickerModal } from "@/components/layout/AdminModePickerModal";
import Link from "next/link";

type AppRouteShellProps = {
  children: ReactNode;
};

const AUTH_REQUIRED_PREFIXES = [
  "/profile",
  "/minha-conta",
  "/history",
  "/achievements",
  "/simulado",
  "/avaliar",
];

export function AppRouteShell({ children }: AppRouteShellProps) {
  const pathname = usePathname();
  const place = getAppPlace(pathname);
  const router = useRouter();
  const { hydrated, isProfileComplete, profile } = useUserProfile();
  const { isAuthenticated, isPending: authPending } = useAuth();
  // Guests have no UserProfile row, so isProfileComplete is permanently false for
  // them — the onboarding guard below only applies to logged-in users.
  const isGuest = !authPending && !isAuthenticated;
  const {
    mode: adminMode,
    hydrated: adminModeHydrated,
    hydrate: hydrateAdminMode,
    setMode,
  } = useAdminModeStore();
  const isAdmin = profile.role === "admin";
  const [disabledRoutes, setDisabledRoutes] = useState<Set<string>>(new Set());

  const {
    hydrated: simHydrated,
    isActive: simulatedExamActive,
    restoredFromStorage,
    clearSession,
    acknowledgeRestoredSession,
  } = useSimulatedExam();
  const recoveredExamDialogOpen = Boolean(
    simHydrated && simulatedExamActive && restoredFromStorage && pathname !== "/simulado",
  );

  const arenaSession = useArenaBattleStore((s) => s.session);
  const endArenaBattle = useArenaBattleStore((s) => s.endBattle);
  const arenaScenario = useArenaBattleStore((s) => findArenaScenario(s.scenarioId));
  const arenaBattleActive = Boolean(arenaSession);
  const onboardingStep = getOnboardingStep();
  const guardReady =
    hydrated &&
    !authPending &&
    (!isAdmin || adminModeHydrated) &&
    (isGuest ||
      isProfileComplete ||
      (onboardingStep === "manual" && pathname === "/help") ||
      (onboardingStep === "profile" && pathname === "/profile") ||
      (!onboardingStep && (pathname === "/profile" || pathname === "/help")));
  const guestOnProtectedRoute = Boolean(
    isGuest &&
    pathname &&
    AUTH_REQUIRED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ),
  );

  useEffect(() => {
    hydrateAdminMode();
  }, [hydrateAdminMode]);

  // Fetch home config once on mount; build a set of disabled route ids for fast lookup
  useEffect(() => {
    void fetch("/api/admin/home-config")
      .then((r) => r.json())
      .then((data: HomeConfig) => {
        const disabled = new Set(data.apps.filter((a) => !a.enabled).map((a) => a.id));
        setDisabledRoutes(disabled);
      })
      .catch(() => undefined); // fail open — never block navigation on config errors
  }, []);

  // Redirect to /home if the user navigates directly to a disabled app route
  useEffect(() => {
    if (!pathname || disabledRoutes.size === 0) return;
    const segment = pathname.slice(1).split("/")[0];
    if (segment && disabledRoutes.has(segment)) {
      router.replace("/home");
    }
  }, [pathname, disabledRoutes, router]);

  useEffect(() => {
    if (!isAdmin || !adminModeHydrated || adminMode !== "admin") return;
    router.replace("/admin");
  }, [isAdmin, adminMode, adminModeHydrated, router]);

  useEffect(() => {
    if (!pathname || !simHydrated || authPending || isGuest) {
      return;
    }

    if (pathname === "/simulado") {
      return;
    }

    if (!simulatedExamActive) {
      return;
    }

    if (restoredFromStorage) {
      return;
    }

    router.replace("/simulado");
  }, [
    authPending,
    isGuest,
    pathname,
    restoredFromStorage,
    router,
    simHydrated,
    simulatedExamActive,
  ]);

  useEffect(() => {
    if (!pathname || !arenaSession || pathname === arenaSession.path) return;
    router.replace(arenaSession.path);
  }, [pathname, arenaSession, router]);

  useEffect(() => {
    if (arenaBattleActive) {
      document.documentElement.setAttribute("data-arena-bg", "1");
    } else {
      document.documentElement.removeAttribute("data-arena-bg");
    }
  }, [arenaBattleActive]);

  useEffect(() => {
    if (!pathname || authPending || !isGuest) return;
    if (
      AUTH_REQUIRED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      )
    ) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [authPending, isGuest, pathname, router]);

  useEffect(() => {
    if (!pathname || !hydrated || authPending) {
      return;
    }

    if (isGuest) {
      return;
    }

    if (simHydrated && simulatedExamActive && pathname !== "/simulado") {
      return;
    }

    if (isProfileComplete) {
      if (onboardingStep) {
        clearOnboardingStep();
      }
      return;
    }

    if (onboardingStep === "manual") {
      if (pathname !== "/help") {
        router.replace("/help");
      }
      return;
    }

    if (onboardingStep === "profile") {
      if (pathname !== "/profile") {
        router.replace("/profile");
      }
      return;
    }

    if (pathname === "/profile" || pathname === "/help") {
      return;
    }

    router.replace("/profile");
  }, [
    authPending,
    hydrated,
    isGuest,
    isProfileComplete,
    onboardingStep,
    pathname,
    router,
    simHydrated,
    simulatedExamActive,
  ]);

  function handleResumeRecoveredExam() {
    acknowledgeRestoredSession();
    router.replace("/simulado");
  }

  function handleClearRecoveredExam() {
    clearSession();
  }

  async function handleAbandonBattle() {
    const bossId = arenaSession?.bossId;
    endArenaBattle();
    // Await the server-side reset before navigating — otherwise the arena list's
    // fetch on mount can race the DELETE and render the stale (pre-reset) HP.
    if (bossId) await abandonBattle(bossId).catch(() => undefined);
    router.push("/arena");
  }

  // Sessão ainda carregando, visitante a caminho do login ou admin a caminho do painel.
  const blocked = !guardReady || guestOnProtectedRoute || (isAdmin && adminMode === "admin");

  return (
    <>
      {!blocked && renderApp()}
      <TownLoading active={blocked} />
    </>
  );

  function renderApp() {
    // Admin hasn't chosen yet — show the mode picker
    if (isAdmin && adminMode === null) {
      return (
        <AdminModePickerModal
          userName={profile.name || undefined}
          onSelect={(mode) => {
            setMode(mode);
            if (mode === "admin") {
              router.replace("/admin");
            }
          }}
        />
      );
    }

    return (
      <>
        {arenaBattleActive && (
          <div className="fixed inset-0 z-0 overflow-hidden">
            <video
              key={arenaScenario.videoUrl}
              src={arenaScenario.videoUrl}
              poster={arenaScenario.posterUrl}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
              style={{ imageRendering: "pixelated" }}
            />
            {/* darkens + separates the looping backdrop from the static battle panels above it (parallax depth) */}
            <div className="absolute inset-0 backdrop-blur-[2px] bg-black/30" />
          </div>
        )}
        <AppSky />
        <div className="town-app pixel-bg-adaptive relative z-10 min-h-screen pb-28">
          <Header />
          {place?.place && !arenaBattleActive && <PlaceCover key={place.id} place={place} />}
          {simHydrated && simulatedExamActive && pathname !== "/simulado" && (
            <p className="app-alert" role="status">
              Simulado em andamento. A navegação volta quando você finalizar a prova.
            </p>
          )}
          {arenaBattleActive && (
            <div className="app-alert" role="status">
              <span>Batalha em andamento. Finalize ou abandone para voltar a navegar.</span>
              <button type="button" onClick={handleAbandonBattle} className="min-h-11 underline">
                Abandonar
              </button>
            </div>
          )}
          {children}
          {pathname !== "/simulado" && pathname !== arenaSession?.path && (
            <>
              <footer className="relative pb-2 pt-6 text-center font-reading text-sm text-pixel-subtext">
                <Link
                  href="/privacidade"
                  className="underline underline-offset-4 hover:text-pixel-text"
                >
                  Política de Privacidade
                </Link>
                <p className="mt-1">v{APP_VERSION}</p>
              </footer>
              <BottomNav />
            </>
          )}
        </div>

        <PixelDialog
          open={recoveredExamDialogOpen}
          onOpenChange={() => undefined}
          dismissible={false}
          title="Você tem um simulado pendente"
          describedBy="recovered-exam"
        >
          <p id="recovered-exam" className="font-reading text-base text-pixel-text">
            Encontramos um simulado que você não terminou. Retome agora ou descarte para continuar
            navegando.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <PixelButton variant="ghost" onClick={handleClearRecoveredExam}>
              Descartar
            </PixelButton>
            <PixelButton onClick={handleResumeRecoveredExam}>Retomar simulado</PixelButton>
          </div>
        </PixelDialog>
      </>
    );
  }
}
