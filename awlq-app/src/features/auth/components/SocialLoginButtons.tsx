"use client";

import { TownButton } from "@/components/town/TownButton";
import { authClient } from "@/lib/auth-client";
import Image from "next/image";
import { useEffect } from "react";

const DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons";
const PROVIDERS = [
  { id: "google", name: "Google", icon: `${DEVICON}/google/google-original.svg` },
  { id: "github", name: "GitHub", icon: `${DEVICON}/github/github-original.svg` },
] as const;

type Provider = (typeof PROVIDERS)[number]["id"];

export function SocialLoginButtons({
  disabled,
  onError,
  onPendingChange,
  callbackURL = "/home",
}: {
  disabled?: boolean;
  onError: (message: string) => void;
  onPendingChange?: (pending: boolean) => void;
  callbackURL?: string;
}) {
  // Voltar do provedor restaura a página como estava, com o envio ainda pendente.
  useEffect(() => {
    if (!onPendingChange) return;
    const release = (event: PageTransitionEvent) => {
      if (event.persisted) onPendingChange(false);
    };
    window.addEventListener("pageshow", release);
    return () => window.removeEventListener("pageshow", release);
  }, [onPendingChange]);

  async function handleClick(provider: Provider) {
    onPendingChange?.(true);
    try {
      const { error } = await authClient.signIn.social({ provider, callbackURL });

      if (error) {
        onPendingChange?.(false);
        onError(error.message ?? "Não foi possível continuar com login social.");
      }
    } catch (error) {
      onPendingChange?.(false);
      onError(
        error instanceof Error ? error.message : "Não foi possível continuar com login social.",
      );
    }
  }

  return (
    <>
      <p className="town-divider">ou</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {PROVIDERS.map(({ id, name, icon }) => (
          <TownButton
            key={id}
            variant="quiet"
            disabled={disabled}
            aria-label={`Continuar com ${name}`}
            onClick={() => void handleClick(id)}
          >
            <Image width={20} height={20} src={icon} alt="" />
            {name}
          </TownButton>
        ))}
      </div>
    </>
  );
}
