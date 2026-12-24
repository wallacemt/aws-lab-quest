"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { TownButton } from "@/components/town/TownButton";
import { TownNotice, TownPasswordField } from "@/components/town/TownForm";
import { AuthPanel } from "@/features/auth/components/AuthPanel";
import { authStatus } from "@/features/auth/components/auth-status";

export function ResetPasswordScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const resetErrorCode = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!token) {
      setError("Link de redefinição incompleto. Solicite um novo link.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve ter no mínimo 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          newPassword: password,
        }),
      });

      const payload = (await response.json()) as { message?: string; code?: string };

      if (!response.ok) {
        if (payload.code === "INVALID_TOKEN") {
          throw new Error("Link inválido ou expirado. Solicite um novo link de redefinição.");
        }

        throw new Error(payload.message ?? "Não foi possível redefinir sua senha.");
      }

      setSuccess("Senha redefinida com sucesso. Você será redirecionado para o login.");
      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        router.replace("/login");
      }, 1400);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Erro ao redefinir senha.");
    } finally {
      setLoading(false);
    }
  }

  const tokenError = resetErrorCode === "INVALID_TOKEN";

  return (
    <AuthPanel
      place="Chaveiro da cidade"
      title="Faça uma chave nova"
      lead="Crie uma nova senha para voltar ao app."
      status={authStatus({ loading, error, success })}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        {(tokenError || !token) && (
          <TownNotice tone="warning">
            Link inválido ou expirado. Solicite uma nova redefinição.
          </TownNotice>
        )}
        <TownPasswordField
          id="reset-password"
          label="Nova senha"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onValueChange={setPassword}
        />
        <TownPasswordField
          id="reset-confirm"
          label="Confirmar nova senha"
          toggleLabel="confirmação de senha"
          required
          autoComplete="new-password"
          value={confirmPassword}
          onValueChange={setConfirmPassword}
        />
        {error && <TownNotice tone="error">{error}</TownNotice>}
        {success && <TownNotice tone="success">{success}</TownNotice>}
        <TownButton type="submit" busy={loading} disabled={!token}>
          {loading ? "Salvando..." : "Salvar nova senha"}
        </TownButton>
      </form>
      <p className="auth-foot">
        Precisa de um novo link?{" "}
        <Link href="/forgot-password" className="town-link">
          Solicitar novamente
        </Link>
      </p>
    </AuthPanel>
  );
}
