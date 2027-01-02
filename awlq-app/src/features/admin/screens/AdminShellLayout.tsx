"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAdminStatus } from "@/features/admin/services/admin-api";
import { useAuth } from "@/hooks/useAuth";
import { APP_VERSION } from "@/lib/app-version";
import { useAdminModeStore } from "@/stores/adminModeStore";

const ADMIN_MENU = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/upload", label: "Upload PDF" },
  { href: "/admin/uploads", label: "Historico Uploads" },
  { href: "/admin/users", label: "Usuarios" },
  { href: "/admin/certificacoes", label: "Certificacoes" },
  { href: "/admin/email", label: "Email" },
  { href: "/admin/questions", label: "Banco de Questoes" },
  { href: "/admin/simulados", label: "Simulados" },
  { href: "/admin/biblioteca", label: "Biblioteca" },
  { href: "/admin/trilhas", label: "Trilhas" },
  { href: "/admin/labs", label: "Labs" },
  { href: "/admin/worker", label: "Worker / Geracao" },
  { href: "/admin/config-ia", label: "Config de IA" },
  { href: "/admin/arena", label: "Arena" },
  { href: "/admin/desafio-semanal", label: "Desafio Semanal" },
  { href: "/admin/gamificacao", label: "Gamificacao" },
  { href: "/admin/temas", label: "Temas da Comunidade" },
  { href: "/admin/noticias", label: "Noticias" },
  { href: "/admin/changelog", label: "Changelog" },
  { href: "/admin/reviews", label: "Avaliações" },
  { href: "/admin/home-config", label: "Home Config" },
  { href: "/admin/integracoes", label: "Integrações" },
  { href: "/admin/logs", label: "Logs" },
];

const BREADCRUMB_MAP: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/upload": "Upload PDF",
  "/admin/uploads": "Historico Uploads",
  "/admin/users": "Usuarios",
  "/admin/certificacoes": "Certificacoes",
  "/admin/email": "Email",
  "/admin/questions": "Banco de Questoes",
  "/admin/simulados": "Simulados",
  "/admin/biblioteca": "Biblioteca",
  "/admin/trilhas": "Trilhas",
  "/admin/labs": "Labs",
  "/admin/worker": "Worker / Geracao",
  "/admin/config-ia": "Config de IA",
  "/admin/arena": "Arena",
  "/admin/desafio-semanal": "Desafio Semanal",
  "/admin/gamificacao": "Gamificacao",
  "/admin/temas": "Temas da Comunidade",
  "/admin/noticias": "Noticias",
  "/admin/changelog": "Changelog",
  "/admin/integracoes": "Integrações",
  "/admin/logs": "Logs",
};

function useLiveClock(): string {
  const [time, setTime] = useState(() => new Date().toLocaleTimeString("pt-BR"));

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date().toLocaleTimeString("pt-BR"));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

function resolveBreadcrumb(pathname: string): string {
  if (BREADCRUMB_MAP[pathname]) return BREADCRUMB_MAP[pathname];
  // Match prefix for nested routes (e.g. /admin/users/[id])
  for (const [key, label] of Object.entries(BREADCRUMB_MAP)) {
    if (key !== "/admin" && pathname.startsWith(key)) return label;
  }
  return "Admin";
}

export function AdminShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { signOut } = useAuth();
  const { setMode } = useAdminModeStore();
  const clock = useLiveClock();
  const breadcrumb = resolveBreadcrumb(pathname);

  useEffect(() => {
    async function bootstrap() {
      try {
        await getAdminStatus();
        setAuthorized(true);
      } catch {
        setAuthorized(false);
      } finally {
        setLoading(false);
      }
    }

    bootstrap();
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0f1720] px-6 text-[#e7edf4]">
        <p className="font-mono text-xs uppercase">Validando acesso admin...</p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0f1720] px-6 text-[#e7edf4]">
        <div className="w-full max-w-lg space-y-4 border border-[#334155] bg-[#111827] p-6">
          <p className="font-mono text-xs uppercase text-[#f97316]">Acesso negado</p>
          <p className="font-[var(--font-body)] text-sm leading-6 text-[#cbd5e1]">
            Esta area e exclusiva para administradores. Entre com uma conta admin para continuar.
          </p>
          <div className="flex gap-3">
            <Link
              href="/admin/login"
              className="border border-[#f97316] px-3 py-2 text-xs uppercase text-[#f97316]"
            >
              Login admin
            </Link>
            <Link
              href="/home"
              className="border border-[#334155] px-3 py-2 text-xs uppercase text-[#e2e8f0]"
            >
              Voltar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-admin-background className="min-h-screen bg-admin-bg/90 text-[#e2e8f0]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b  border-[#1e293b] bg-[#0f172a]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex flex-col">
          <p className="font-mono text-xs uppercase text-[#f97316]">Admin Console</p>
          <p className="font-mono text-[10px] uppercase text-[#94a3b8]">{breadcrumb}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[#94a3b8]">{clock}</span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="border border-[#334155] px-3 py-2 text-xs uppercase"
            aria-label="Abrir menu lateral"
            aria-expanded={mobileMenuOpen}
          >
            Menu
          </button>
        </div>
      </header>

      <div className="mx-auto flex min-h-screen  ">
        {mobileMenuOpen && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 lg:hidden"
            aria-label="Fechar menu lateral"
          />
        )}

        <aside
          className={[
            "fixed inset-y-0  left-0 z-50 w-72 border-r border-[#1e293b] bg-[#0f172a] transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          ].join(" ")}
        >
          <div className="flex h-full flex-col p-6 ">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-[#f97316]">Admin Console</p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[#94a3b8]">{breadcrumb}</p>
                <p className="mt-1 font-mono text-[10px] text-[#94a3b8]">{clock}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="border border-[#334155] px-2 py-1 text-[10px] uppercase lg:hidden"
              >
                Fechar
              </button>
            </div>

            <nav
              className="mt-6 flex-1 space-y-2 overflow-y-auto pr-4"
              style={{ scrollbarWidth: "thin", scrollbarColor: "#334155 transparent" }}
            >
              {ADMIN_MENU.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/admin" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={[
                      "block border px-3 py-2 text-xs uppercase transition-colors",
                      active
                        ? "border-[#f97316] bg-[#1f2937] text-[#f97316]"
                        : "border-[#1e293b] text-[#cbd5e1] hover:border-[#334155] hover:bg-[#111827]",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-2 border border-[#38bdf8]/40 px-3 py-2 text-xs uppercase text-[#38bdf8] transition-colors hover:border-[#38bdf8]/70 hover:bg-[#111827]"
                onClick={() => {
                  setMode("user");
                  router.push("/home");
                }}
              >
                <span aria-hidden>🎮</span> Ver como Jogador
              </button>

              <button
                className="flex w-full cursor-pointer border border-red-500/40 px-3 py-2 text-xs uppercase transition-colors hover:border-red-500/80 hover:bg-[#111827]"
                onClick={signOut}
              >
                Sair
              </button>
            </nav>

            <p className="mt-2 font-mono text-[9px] uppercase text-[#64748b]">v{APP_VERSION}</p>
          </div>
        </aside>

        <section className="flex-1 overflow-y-auto p-4 ">{children}</section>
      </div>
    </div>
  );
}
