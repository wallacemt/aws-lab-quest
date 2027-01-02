import {
  ArrowLeft,
  Bell,
  HelpCircle,
  LogOut,
  MessageSquareHeart,
  Settings2,
  Shield,
  Star,
  UserRound,
} from "lucide-react";
import Image from "next/image";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useSimulatedExam } from "@/hooks/useSimulatedExam";
import { usePathname, useRouter } from "next/navigation";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "../ui/theme-toggle";
import { useAdminModeStore } from "@/stores/adminModeStore";
import { useArenaBattleStore } from "@/stores/arenaBattleStore";
import { getAppPlace } from "@/components/layout/app-places";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FontSizeControl } from "../ui/font-size-control";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { formatCompact } from "@/utils/number-format";

export const Header = () => {
  const { user, isAuthenticated, isPending, signOut } = useAuth();
  const { onlineCount } = useOnlineUsers();
  const { isActive: simulatedExamActive, remainingSeconds } = useSimulatedExam();
  const router = useRouter();
  const pathname = usePathname();
  const place = getAppPlace(pathname);
  const inBattle = useArenaBattleStore((s) => Boolean(s.session));
  // Na prova e na batalha a navegação fica travada: o botão só confundiria.
  const canGoBack = place && !simulatedExamActive && !inBattle;
  const { avatarUrl, profile } = useUserProfile();
  const { setMode } = useAdminModeStore();
  const isAdmin = profile.role === "admin";
  const xpTarget = profile.totalXp ?? 0;
  const [displayXp, setDisplayXp] = useState(xpTarget);
  const displayXpRef = useRef(xpTarget);
  const initializedRef = useRef(false);
  const [gains, setGains] = useState(0);
  const [hasUnreadNews, setHasUnreadNews] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useHideOnScroll(headerRef, !simulatedExamActive);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (pathname === "/changelog") {
      setHasUnreadNews(false);
      return;
    }
    let active = true;
    fetch("/api/changelog?summary=1")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data) setHasUnreadNews(Boolean(data.hasUnread));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isAuthenticated, pathname]);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      displayXpRef.current = xpTarget;
      return;
    }

    const from = displayXpRef.current;
    const to = xpTarget;

    if (from === to) {
      return;
    }

    if (to > from) setGains((value) => value + 1);
    const startedAt = performance.now();
    const delta = to - from;
    const duration = Math.max(250, Math.min(900, Math.abs(delta) * 24));
    let frameId = 0;

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(from + delta * eased);

      displayXpRef.current = nextValue;
      setDisplayXp(nextValue);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [xpTarget]);

  const simMinutes = Math.floor(Math.max(0, remainingSeconds) / 60)
    .toString()
    .padStart(2, "0");
  const simSeconds = (Math.max(0, remainingSeconds) % 60).toString().padStart(2, "0");
  const simTimerLabel = `${simMinutes}:${simSeconds}`;

  return (
    <header ref={headerRef} className="app-header">
      <div className="app-sign">
        <div className="app-where">
          {canGoBack && (
            <Link
              href={place.back.href}
              className="app-back"
              aria-label={`Voltar para ${place.back.label}`}
            >
              <ArrowLeft size={20} aria-hidden="true" />
              <span>{place.back.label}</span>
            </Link>
          )}
          <Link href="/home" className="app-brand" aria-label="Lab Quest, início">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG local */}
            <img src="/town/brand/lq-symbol.svg" alt="" width={32} height={32} />
            {!place && <span>Lab Quest</span>}
          </Link>
          {place && <span className="app-title">{place.title}</span>}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {simulatedExamActive ? (
            <span className="app-chip" data-tone="danger">
              Simulado {simTimerLabel}
            </span>
          ) : (
            <>
              {onlineCount > 1 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="app-chip max-md:hidden">
                      <span className="app-online" aria-hidden="true" />
                      {formatCompact(onlineCount)}
                      <span className="sr-only"> usuários online</span>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Usuários online</TooltipContent>
                </Tooltip>
              )}
              {isAuthenticated && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span key={gains} className="app-chip" data-gain={gains || undefined}>
                      <Star className="size-4 fill-primary text-primary" aria-hidden="true" />
                      <span>{formatCompact(displayXp)}</span>
                      <span className="sr-only"> XP</span>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>XP Acumulado</TooltipContent>
                </Tooltip>
              )}
              {isAdmin && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("admin");
                        router.push("/admin");
                      }}
                      className="app-icon-button"
                      aria-label="Ir para o painel admin"
                    >
                      <Shield size={20} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Painel de administração</TooltipContent>
                </Tooltip>
              )}
            </>
          )}

          {!simulatedExamActive && isAuthenticated && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link href="/changelog" className="app-icon-button relative" aria-label="Novidades">
                  <Bell size={20} />
                  {hasUnreadNews && (
                    <span
                      className="absolute right-1 top-1 size-2 rounded-full bg-[var(--pixel-primary)]"
                      aria-label="Não lido"
                    />
                  )}
                </Link>
              </TooltipTrigger>
              <TooltipContent>Novidades</TooltipContent>
            </Tooltip>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="app-icon-button"
                aria-label="Preferências"
                title="Preferências"
              >
                <Settings2 size={20} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={12} className="app-menu">
              <div className="grid gap-2 p-1">
                <ThemeToggle className="w-full" />
                <FontSizeControl />
              </div>
              <DropdownMenuSeparator className="my-2 bg-[var(--pixel-border)] opacity-40" />
              <DropdownMenuItem asChild>
                <Link href="/help" className="app-menu-item">
                  <HelpCircle size={18} />
                  Ajuda
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/privacidade" className="app-menu-item">
                  Política de Privacidade
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {!simulatedExamActive && !isPending && !isAuthenticated && (
            <Link href="/login" className="app-enter">
              Entrar
            </Link>
          )}
          {!simulatedExamActive && isAuthenticated && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="app-icon-button app-avatar"
                  aria-label="Menu do usuario"
                  title={user?.name ?? "Você"}
                >
                  {avatarUrl ? (
                    <Image src={avatarUrl} alt="" width={96} height={96} />
                  ) : (
                    (user?.name ?? "?").charAt(0).toUpperCase()
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={12} className="app-menu">
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="app-menu-item">
                    <UserRound size={18} />
                    Meu perfil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/avaliar" className="app-menu-item">
                    <MessageSquareHeart size={18} />
                    Avaliar o app
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut} className="app-menu-item" data-tone="danger">
                  <LogOut size={18} />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
};

/** Esconde a placa ao descer e mostra ao subir. Mexe só no atributo, sem renderizar a cada rolagem. */
function useHideOnScroll(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    header.dataset.hidden = "false";
    if (!enabled) return;

    let last = window.scrollY;
    function onScroll() {
      const top = window.scrollY;
      if (Math.abs(top - last) < 8) return;
      header!.dataset.hidden = String(top > last && top > 120);
      last = top;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ref, enabled]);
}
