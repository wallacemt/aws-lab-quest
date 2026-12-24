import { HelpCircle, Settings2, Star } from "lucide-react";
import Image from "next/image";

import { useTheme } from "next-themes";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useSimulatedExam } from "@/hooks/useSimulatedExam";
import { useRouter } from "next/navigation";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "../ui/theme-toggle";
import { useAdminModeStore } from "@/stores/adminModeStore";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FontSizeControl } from "../ui/font-size-control";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { formatCompact } from "@/utils/number-format";

export const Header = () => {
  const { theme } = useTheme();

  const { user, isAuthenticated, isPending, signOut } = useAuth();
  const { onlineCount } = useOnlineUsers();
  const { isActive: simulatedExamActive, remainingSeconds } = useSimulatedExam();
  const router = useRouter();
  const { avatarUrl, profile } = useUserProfile();
  const { setMode } = useAdminModeStore();
  const isAdmin = profile.role === "admin";
  const xpTarget = profile.totalXp ?? 0;
  const [displayXp, setDisplayXp] = useState(xpTarget);
  const displayXpRef = useRef(xpTarget);
  const initializedRef = useRef(false);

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
    <header className=" top-0 z-40 w-full border-b-2 border-pixel-border rounded-none bg-background/90 px-4 py-3 flex items-center justify-between">
      {/* Esquerda: Logo + Nome */}
      <div className="flex items-center gap-3">
        <Link href="/home" className="flex min-w-0 items-center gap-3">
          <div
            className={`pixel-cloud-icon ${theme === "dark" ? "bg-primary" : ""}`}
            aria-hidden="true"
          >
            <Image src={"/logo.png"} alt="AWS Quest logo" height={260} width={260} />
          </div>
          <div className="hidden min-w-0 sm:block">
            <h1 className="font-mono text-lg md:text-xl font-bold tracking-wider  hidden sm:block mt-1">
              AWS<span className="text-primary">Q</span>
            </h1>
          </div>
        </Link>
      </div>
      {simulatedExamActive && (
        <div className="flex items-center gap-2 border-2 border-red-500 bg-red-900/20 px-3 py-2">
          <span className="font-mono text-[10px] uppercase text-red-300">
            Simulado {simTimerLabel}
          </span>
        </div>
      )}

      <div className="flex items-center gap-2 md:gap-4">
        {/* Online Users */}
        {!simulatedExamActive && (
          <>
            {onlineCount > 1 && (
              <Tooltip>
                <TooltipTrigger>
                  <div className="hidden md:flex items-center gap-2 bg-pixel-card retro-border border-2 px-3 py-1 rounded-lg retro-shadow-sm">
                    <div className="relative flex h-3 w-3 items-center justify-center animate-pulse">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-95"></span>
                    </div>
                    <span className="font-mono font-bold text-pixel-text text-[0.6rem] mt-0.5">
                      {formatCompact(onlineCount)}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>Usuarios Online</TooltipContent>
              </Tooltip>
            )}
            {/* XP Badge */}
            {isAuthenticated && (
              <Tooltip>
                <TooltipTrigger>
                  <div className="flex items-center gap-1.5 bg-pixel-card retro-border border-2 px-2 md:px-2 py-1 rounded-lg retro-shadow-sm">
                    <Star className="w-4 h-4 text-primary fill-primary" />
                    <span className="font-mono font-bold text-pixel-text text-[0.6rem]  ">
                      {formatCompact(displayXp)}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>XP Acumulado</TooltipContent>
              </Tooltip>
            )}
          </>
        )}

        {/* Admin mode toggle — visible only to admin users */}
        {isAdmin && !simulatedExamActive && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => {
                  setMode("admin");
                  router.push("/admin");
                }}
                className="flex items-center gap-1.5 border border-[#f97316]/50 bg-[#f97316]/10 px-2 py-1 font-mono text-[10px] uppercase text-[#f97316] transition-colors hover:border-[#f97316] hover:bg-[#f97316]/20 active:scale-95"
                aria-label="Ir para painel admin"
              >
                <span aria-hidden>🛡️</span>
                <span className="hidden sm:inline">Admin</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Ir para o painel de administracao</TooltipContent>
          </Tooltip>
        )}

        {/* Icons de utilidades*/}
        <div className="flex items-center gap-1 md:gap-2">
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger
                  asChild
                  className="border-none p-2 text-pixel-subtext hover:text-pixel-text transition-colors rounded-lg hover:bg-pixel-muted active:scale-95  "
                >
                  <Button
                    className="bg-transparent cursor-pointer hover:bg-transparent"
                    size={"icon"}
                    aria-label="Configuracoes"
                    title="Configuracoes"
                  >
                    <span className="sr-only">Configuracoes</span>
                    <Settings2 className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Preferencias</TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="end"
              className="w-45 flex flex-col items-center justify-center bg-pixel-card retro-border border-2 rounded-lg"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <ThemeToggle className="w-full" />
                </DropdownMenuLabel>
                <DropdownMenuItem>
                  <FontSizeControl />
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator className="text-white border-2 w-full" />
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <Tooltip>
                    <TooltipTrigger>
                      <Link
                        href={"/help"}
                        className=" w-full px-3 py-2 font-mono text-[0.6rem] uppercase hover:bg-muted p-2 bg-transparent transition-colors rounded-lg hover:bg-pixel-muted active:scale-95 flex items-center justify-center"
                      >
                        <p>Ajuda</p>
                        <HelpCircle className="w-5 h-5 md:w-6 md:h-6" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent>Area de Ajuda</TooltipContent>
                  </Tooltip>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Avatar */}
          {!simulatedExamActive && !isPending && !isAuthenticated && (
            <Button
              asChild
              className="border-2 border-[var(--pixel-border)] bg-pixel-card px-3 font-mono text-xs uppercase text-pixel-text shadow-[3px_3px_0_0_var(--pixel-shadow)] hover:bg-pixel-muted"
            >
              <Link href="/login">Entrar</Link>
            </Button>
          )}
          {!simulatedExamActive && isAuthenticated && (
            <>
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger>
                    <DropdownMenuTrigger
                      asChild
                      className="flex items-center justify-center hover:border-[var(--pixel-primary)]"
                    >
                      <div
                        className="h-12 w-12 overflow-hidden border-4 border-[var(--pixel-border)] shadow-[4px_4px_0_0_var(--pixel-shadow)]"
                        aria-label="Menu do usuario"
                        title="Menu do usuario"
                      >
                        {avatarUrl ? (
                          <Image
                            src={avatarUrl}
                            alt="Avatar"
                            width={96}
                            height={96}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[var(--pixel-muted)] font-mono text-2xl text-[var(--pixel-subtext)]">
                            {(user?.name ?? "?").charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent>{user?.name ?? "Você"}</TooltipContent>
                </Tooltip>
                <DropdownMenuContent
                  align="end"
                  className="w-45 flex flex-col items-center justify-center bg-pixel-card retro-border border-2 rounded-lg"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuItem>
                      <Link
                        href="/profile"
                        className="block w-full px-3 py-2 font-mono text-[0.6rem] uppercase hover:bg-muted"
                      >
                        Meu Perfil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        href="/avaliar"
                        className="block w-full px-3 py-2 font-mono text-[0.6rem] uppercase hover:bg-muted"
                      >
                        Avaliar o app
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={signOut}>
                      <div className="block w-full px-3 py-2 text-left font-mono text-[0.6rem] uppercase text-red-500 hover:bg-muted">
                        Sair
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
