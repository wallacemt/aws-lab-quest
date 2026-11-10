"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { authClient } from "@/lib/auth-client";
import { Turnstile } from "@/components/auth/Turnstile";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { EyeClosed, EyeIcon } from "lucide-react";

export function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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
      setError("Nome de usuario invalido. Use 3-24 caracteres com letras, numeros ou _.");
      return;
    }

    if (!ageConfirmed) {
      setError("Este servico e destinado a maiores de 18 anos.");
      return;
    }

    if (!privacyAccepted) {
      setError("Voce precisa aceitar a Politica de Privacidade para criar uma conta.");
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
    setSuccess("Conta criada com sucesso. Aguarde a aprovacao do administrador para fazer login.");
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
        setError(data.error ?? "Nao foi possivel gerar username.");
        return;
      }

      setUsername(data.username);
    } catch {
      return;
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="pixel-shell relative min-h-screen bg-[var(--pixel-bg)]">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mb-3 flex justify-center">
            <Image
              src={"/logo.png"}
              alt="AWS Quest logo"
              width={124}
              height={124}
              priority
              className="h-auto w-28 sm:w-32"
            />
          </div>
          <h1 className="font-mono text-xl text-[var(--pixel-primary)] drop-shadow-[2px_2px_0_rgba(0,0,0,0.5)]">
            AWS QUEST
          </h1>
          <p className="mt-2 font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
            Crie sua conta e entre na jornada
          </p>
        </div>

        <PixelCard className="w-full max-w-md space-y-5">
          <h2 className="text-center font-mono text-xs uppercase text-[var(--pixel-primary)]">Criar Conta</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block font-[var(--font-body)] text-sm">
              Nome de jogador
              <input
                type="text"
                required
                autoComplete="name"
                className="mt-1 w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-[var(--font-body)] focus:outline-none focus:ring-2 focus:ring-[var(--pixel-primary)]"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block font-[var(--font-body)] text-sm">
              Nome de usuario unico
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  autoComplete="username"
                  className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-[var(--font-body)] lowercase focus:outline-none focus:ring-2 focus:ring-[var(--pixel-primary)]"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex: cloud_runner_123"
                />
                <button
                  type="button"
                  onClick={async () => await generateRandomUsername()}
                  className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] px-3 py-2 font-mono text-[8px] uppercase hover:bg-[var(--pixel-muted)]"
                >
                  Aleatorio
                </button>
              </div>
              <p className="mt-1 font-mono text-[8px] uppercase text-[var(--pixel-subtext)]">
                Deixe vazio para gerar automaticamente.
              </p>
            </label>

            <label className="block font-[var(--font-body)] text-sm">
              E-mail
              <input
                type="email"
                required
                autoComplete="email"
                className="mt-1 w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 font-[var(--font-body)] focus:outline-none focus:ring-2 focus:ring-[var(--pixel-primary)]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block font-[var(--font-body)] text-sm">
              Senha
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  minLength={8}
                  className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 pr-16 font-[var(--font-body)] focus:outline-none focus:ring-2 focus:ring-[var(--pixel-primary)]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2  px-2 py-1 font-mono text-[8px] uppercase "
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  title={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeClosed /> : <EyeIcon />}
                </button>
              </div>
            </label>

            <label className="block font-[var(--font-body)] text-sm">
              Confirmar senha
              <div className="relative mt-1">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 pr-16 font-[var(--font-body)] focus:outline-none focus:ring-2 focus:ring-[var(--pixel-primary)]"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2   px-2 py-1 font-mono text-[8px] uppercase "
                  aria-label={showConfirmPassword ? "Ocultar confirmacao de senha" : "Mostrar confirmacao de senha"}
                  title={showConfirmPassword ? "Ocultar confirmacao de senha" : "Mostrar confirmacao de senha"}
                >
                  {showConfirmPassword ? <EyeClosed /> : <EyeIcon />}
                </button>
              </div>
            </label>

            {/* Age confirmation — LGPD Art. 14 */}
            <label className="flex cursor-pointer items-start gap-3 font-[var(--font-body)] text-sm">
              <input
                type="checkbox"
                required
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] accent-[var(--pixel-primary)]"
              />
              <span>
                Confirmo que tenho{" "}
                <strong>18 anos ou mais</strong>. Este servico e destinado a maiores de 18 anos.
              </span>
            </label>

            {/* Privacy policy acceptance */}
            <label className="flex cursor-pointer items-start gap-3 font-[var(--font-body)] text-sm">
              <input
                type="checkbox"
                required
                checked={privacyAccepted}
                onChange={(e) => setPrivacyAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] accent-[var(--pixel-primary)]"
              />
              <span>
                Li e aceito a{" "}
                <Link href="/privacidade" target="_blank" className="font-semibold text-[var(--pixel-primary)] underline">
                  Politica de Privacidade
                </Link>
              </span>
            </label>

            <Turnstile key={captchaKey} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />

            {error && (
              <PixelCard className="border-red-500 bg-red-900/30 py-2">
                <p className="font-[var(--font-body)] text-sm text-red-300">{error}</p>
              </PixelCard>
            )}

            {success && (
              <PixelCard className="border-green-500 bg-green-900/30 py-2">
                <p className="font-[var(--font-body)] text-sm text-green-300">{success}</p>
              </PixelCard>
            )}

            <PixelButton
              type="submit"
              disabled={
                loading ||
                !ageConfirmed ||
                !privacyAccepted ||
                (Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) && !captchaToken)
              }
              className="w-full"
            >
              {loading ? "Criando conta..." : "Criar Conta"}
            </PixelButton>
          </form>

          <SocialLoginButtons disabled={loading || !ageConfirmed || !privacyAccepted} onError={setError} />
          {!(ageConfirmed && privacyAccepted) && (
            <p className="text-center font-mono text-[8px] uppercase text-[var(--pixel-subtext)]">
              Marque as confirmações acima para usar o login social.
            </p>
          )}

          <p className="text-center font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-[var(--pixel-primary)] underline">
              Fazer login
            </Link>
          </p>
        </PixelCard>
      </div>
    </div>
  );
}
