"use client";

import { TownButton } from "@/components/town/TownButton";
import { authClient } from "@/lib/auth-client";
import Image from "next/image";

const DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons";
const PROVIDERS = [
  { id: "google", name: "Google", icon: `${DEVICON}/google/google-original.svg` },
  { id: "github", name: "GitHub", icon: `${DEVICON}/github/github-original.svg` },
] as const;

type Provider = (typeof PROVIDERS)[number]["id"];

export function SocialLoginButtons({
  disabled,
  onError,
  callbackURL = "/home",
}: {
  disabled?: boolean;
  onError: (message: string) => void;
  callbackURL?: string;
}) {
  async function handleClick(provider: Provider) {
    try {
      const { error } = await authClient.signIn.social({ provider, callbackURL });

      if (error) {
        onError(error.message ?? "Não foi possível continuar com login social.");
      }
    } catch (error) {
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
