"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TownButton } from "@/components/town/TownButton";
import { authClient } from "@/lib/auth-client";
import { Turnstile } from "@/components/auth/Turnstile";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";
import { TownField, TownNotice, TownPasswordField } from "@/components/town/TownForm";
import { AuthPanel } from "@/features/auth/components/AuthPanel";
import { authStatus } from "@/features/auth/components/auth-status";

export function LoginScreen() {
  return <LoginScreenBase mode="user" />;
}

export function AdminLoginScreen() {
  return <LoginScreenBase mode="admin" />;
}

function LoginScreenBase({ mode }: { mode: "user" | "admin" }) {
  const router = useRouter();
  const from =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("from") : null;
  const safeTarget =
    from && from.startsWith("/") && !from.startsWith("//") && from !== "/" ? from : "/home";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [socialPending, setSocialPending] = useState(false);
  const [entered, setEntered] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);

  function resetCaptcha() {
    setCaptchaToken(null);
    setCaptchaKey((k) => k + 1);
  }

  async function checkAdminAccess(): Promise<boolean> {
    const response = await fetch("/api/admin/status", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    return response.ok;
  }

  async function checkUserAccessStatus(): Promise<{
    active: boolean;
    accessStatus: "pending" | "approved" | "rejected";
  } | null> {
    const response = await fetch("/api/user/access-status", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as {
      active: boolean;
      accessStatus: "pending" | "approved" | "rejected";
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: authError } = await authClient.signIn.email({
      email,
      password,
      fetchOptions: captchaToken ? { headers: { "x-captcha-response": captchaToken } } : undefined,
    });

    if (authError) {
      setError(authError.message ?? "Credenciais inválidas. Verifique e-mail e senha.");
      setLoading(false);
      resetCaptcha();
      return;
    }

    const access = await checkUserAccessStatus();
    if (!access || !access.active) {
      await authClient.signOut();
      setError("Conta desativada. Entre em contato com o administrador.");
      setLoading(false);
      resetCaptcha();
      return;
    }

    if (access.accessStatus === "pending") {
      await authClient.signOut();
      setError("Cadastro recebido. Aguarde a aprovação de um administrador para acessar.");
      setLoading(false);
      resetCaptcha();
      return;
    }

    if (access.accessStatus === "rejected") {
      await authClient.signOut();
      setError("Seu cadastro foi recusado. Entre em contato com o administrador.");
      setLoading(false);
      resetCaptcha();
      return;
    }

    const isAdmin = await checkAdminAccess();

    if (mode === "admin") {
      if (!isAdmin) {
        await authClient.signOut();
        setError("Conta sem permissão de administrador.");
        setLoading(false);
        resetCaptcha();
        return;
      }

      setEntered(true);
      router.replace("/admin");
      return;
    }

    setEntered(true);
    if (isAdmin) {
      router.replace("/admin");
      return;
    }

    router.replace(safeTarget);
  }

  const isAdminMode = mode === "admin";
  const captchaPending = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) && !captchaToken;

  return (
    <AuthPanel
      place={isAdminMode ? "Entrada da prefeitura" : "Entrada da cidade"}
      title={isAdminMode ? "Área administrativa" : "Bem-vindo de volta"}
      lead={
        isAdminMode
          ? "Acesso restrito a administradores."
          : "Entre para continuar seus estudos de onde parou."
      }
      status={authStatus({ loading: loading || socialPending, error, success: entered })}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <TownField
          id="login-email"
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
        />
        <div>
          <TownPasswordField
            id="login-password"
            label="Senha"
            required
            autoComplete="current-password"
            value={password}
            onValueChange={setPassword}
          />
          {!isAdminMode && (
            <p className="town-hint text-right">
              <Link href="/forgot-password" className="town-link">
                Esqueci minha senha
              </Link>
            </p>
          )}
        </div>

        <Turnstile
          key={captchaKey}
          onVerify={setCaptchaToken}
          onExpire={() => setCaptchaToken(null)}
        />
        {error && <TownNotice tone="error">{error}</TownNotice>}

        <TownButton type="submit" busy={loading} disabled={captchaPending}>
          {loading ? "Entrando..." : "Entrar na cidade"}
        </TownButton>
        {!isAdminMode && (
          <SocialLoginButtons
            disabled={loading || socialPending}
            onError={setError}
            onPendingChange={setSocialPending}
            callbackURL={safeTarget}
          />
        )}
      </form>
      {!isAdminMode && (
        <p className="auth-foot">
          Não tem conta?{" "}
          <Link href="/register" className="town-link">
            Criar conta
          </Link>
        </p>
      )}
    </AuthPanel>
  );
}
