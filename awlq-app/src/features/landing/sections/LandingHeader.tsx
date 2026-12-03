"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { AutoHideHeader } from "@/components/ui/auto-hide-header";

type LandingUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
} | null;

type Props = {
  user: LandingUser;
};

export function LandingHeader({ user }: Props) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
  }

  return (
    <AutoHideHeader>
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 backdrop-blur-md bg-black/40 border-b border-white/10">
      {/* Left: Logo */}
      <Link href="/" className="flex items-center gap-3 relative">
        <div>
          <Image src="/logo.png" alt="AWS Quest logo" height={60} width={60} className="h-12 w-12" />
        </div>
        <span className="hidden sm:block font-mono text-base font-bold tracking-wider">
          AWSL<span style={{ color: "var(--landing-accent-2)" }}>Q</span>
        </span>
      </Link>

      {/* Right */}
      {user ? (
        <div className="relative flex items-center gap-3">
          <Link
            href="/home"
            className="hidden sm:flex items-center gap-2 border border-[var(--landing-accent-2)] px-3 py-1.5 font-mono text-[10px] uppercase text-[var(--landing-accent-2)] hover:bg-[var(--landing-accent-2)]/10 transition-colors"
          >
            Ir para o App
          </Link>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="h-9 w-9 overflow-hidden border-2 border-[var(--landing-border-strong)] hover:border-[var(--landing-accent-2)] transition-colors"
          >
            {user.image ? (
              <Image src={user.image} alt={user.name} width={36} height={36} className="h-full w-full object-cover" />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center font-mono text-sm font-bold"
                style={{ background: "var(--landing-surface)" }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-12 min-w-[160px] border border-[var(--landing-border)] shadow-xl"
              style={{ background: "var(--landing-surface)" }}
            >
              <Link
                href="/profile"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2.5 font-mono text-[10px] uppercase text-[var(--landing-text)] hover:bg-white/10"
              >
                Meu Perfil
              </Link>
              <Link
                href="/home"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2.5 font-mono text-[10px] uppercase text-[var(--landing-text)] hover:bg-white/10"
              >
                Ir para o App
              </Link>
              <button
                onClick={handleSignOut}
                className="block w-full px-4 py-2.5 text-left font-mono text-[10px] uppercase text-red-400 hover:bg-white/10"
              >
                Sair
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="border border-[var(--landing-border-strong)] px-3 py-1.5 font-mono text-[10px] uppercase text-[var(--landing-text)] hover:border-white/60 hover:text-[var(--landing-text)] transition-colors"
          >
            Entrar
          </Link>
          <Link
            href="/register"
            className="border px-3 py-1.5 font-mono text-[10px] uppercase transition-colors"
            style={{
              borderColor: "var(--landing-accent-2)",
              color: "var(--landing-accent-2)",
            }}
          >
            Criar Conta
          </Link>
        </div>
      )}
      </header>
    </AutoHideHeader>
  );
}
