"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TownButton } from "@/components/town/TownButton";
import { authClient } from "@/lib/auth-client";
import { Turnstile } from "@/components/auth/Turnstile";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";
import { TownCheck, TownField, TownNotice, TownPasswordField } from "@/components/town/TownForm";
import { AuthPanel } from "@/features/auth/components/AuthPanel";
import { authStatus } from "@/features/auth/components/auth-status";

export function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [socialPending, setSocialPending] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);

  function resetCaptcha() {
    setCaptchaToken(null);
    setCaptchaKey((k) => k + 1);
  }

  function normalizeUsername(value: string) {
    return value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");
  }

  function isValidUsername(value: string) {
    return /^[a-z0-9_]{3,24}$/.test(value);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normalizedUsername = normalizeUsername(username);

    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve ter no mínimo 8 caracteres.");
      return;
    }

    if (normalizedUsername && !isValidUsername(normalizedUsername)) {
      setError("Nome de usuário inválido. Use de 3 a 24 caracteres, com letras, números ou _.");
      return;
    }

    if (!ageConfirmed) {
      setError("Este serviço é destinado a maiores de 18 anos.");
      return;
    }

    if (!privacyAccepted) {
      setError("Você precisa aceitar a Política de Privacidade para criar uma conta.");
      return;
    }

    setLoading(true);

    const { error: authError } = await authClient.signUp.email({
      name,
      email,
      password,
      fetchOptions: captchaToken ? { headers: { "x-captcha-response": captchaToken } } : undefined,
    });

    if (authError) {
      setError(authError.message ?? "Erro ao criar conta. Tente novamente.");
      setLoading(false);
      resetCaptcha();
      return;
    }

    await authClient.signOut();
    setSuccess("Conta criada com sucesso. Aguarde a aprovação do administrador para fazer login.");
    window.setTimeout(() => {
      router.replace("/login");
    }, 1200);
  }
  const generateRandomUsername = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/user/username/generate");
      const data = (await response.json()) as { username?: string; error?: string };
      if (!response.ok || !data.username) {
        setError(data.error ?? "Não foi possível gerar um nome de usuário.");
        return;
      }

      setUsername(data.username);
    } catch {
      return;
    } finally {
      setLoading(false);
    }
  };
  const consentPending = !ageConfirmed || !privacyAccepted;
  const captchaPending = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) && !captchaToken;

  return (
    <AuthPanel
      place="Registro da cidade"
      title="Tire seu passaporte"
      lead="Crie sua conta para começar a estudar na cidade."
      status={authStatus({ loading: loading || socialPending, error, success })}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <TownField
          id="register-name"
          label="Nome de jogador"
          type="text"
          required
          autoComplete="name"
          value={name}
          onValueChange={setName}
        />
        <TownField
          id="register-username"
          label="Nome de usuário"
          hint="Deixe vazio para gerar automaticamente."
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          placeholder="ex.: cloud_runner_123"
          value={username}
          onValueChange={setUsername}
          action={
            <button
              type="button"
              className="town-field-action"
              onClick={() => void generateRandomUsername()}
            >
              Aleatório
            </button>
          }
        />
        <TownField
          id="register-email"
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
        />
        <TownPasswordField
          id="register-password"
          label="Senha"
          required
          autoComplete="new-password"
          minLength={8}
          value={password}
          onValueChange={setPassword}
        />
        <TownPasswordField
          id="register-confirm"
          label="Confirmar senha"
          toggleLabel="confirmação de senha"
          required
          autoComplete="new-password"
          value={confirm}
          onValueChange={setConfirm}
        />

        <div>
          {/* Confirmação de idade: LGPD, art. 14 */}
          <TownCheck checked={ageConfirmed} onCheckedChange={setAgeConfirmed}>
            Confirmo que tenho <strong>18 anos ou mais</strong>.
          </TownCheck>
          <TownCheck checked={privacyAccepted} onCheckedChange={setPrivacyAccepted}>
            Li e aceito a{" "}
            <Link href="/privacidade" target="_blank" className="town-link">
              Política de Privacidade
            </Link>
          </TownCheck>
        </div>

        <Turnstile
          key={captchaKey}
          onVerify={setCaptchaToken}
          onExpire={() => setCaptchaToken(null)}
        />
        {error && <TownNotice tone="error">{error}</TownNotice>}
        {success && <TownNotice tone="success">{success}</TownNotice>}

        <TownButton type="submit" busy={loading} disabled={consentPending || captchaPending}>
          {loading ? "Criando conta..." : "Criar conta"}
        </TownButton>
        <SocialLoginButtons
          disabled={loading || consentPending || socialPending}
          onError={setError}
          onPendingChange={setSocialPending}
        />
        {consentPending && (
          <p className="town-hint text-center">
            Marque as duas confirmações acima para criar a conta ou usar o login social.
          </p>
        )}
      </form>
      <p className="auth-foot">
        Já tem conta?{" "}
        <Link href="/login" className="town-link">
          Fazer login
        </Link>
      </p>
    </AuthPanel>
  );
}
