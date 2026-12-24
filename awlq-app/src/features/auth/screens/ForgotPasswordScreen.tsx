"use client";

import { useState } from "react";
import Link from "next/link";
import { TownButton } from "@/components/town/TownButton";
import { TownField, TownNotice } from "@/components/town/TownForm";
import { AuthPanel } from "@/features/auth/components/AuthPanel";
import { authStatus } from "@/features/auth/components/auth-status";

function getResetRedirectUrl() {
  if (typeof window === "undefined") {
    return "/reset-password";
  }

  return `${window.location.origin}/reset-password`;
}

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          redirectTo: getResetRedirectUrl(),
        }),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "Não foi possível enviar o link de redefinição.");
      }

      setMessage("Se o e-mail existir, você receberá um link para redefinir a senha.");
      setEmail("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Erro ao solicitar redefinição de senha.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPanel
      place="Chaveiro da cidade"
      title="Perdeu a chave?"
      lead="Informe seu e-mail e enviaremos um link para redefinir a senha."
      status={authStatus({ loading, error, success: message })}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <TownField
          id="forgot-email"
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
        />
        {error && <TownNotice tone="error">{error}</TownNotice>}
        {message && <TownNotice tone="success">{message}</TownNotice>}
        <TownButton type="submit" busy={loading}>
          {loading ? "Enviando..." : "Enviar link"}
        </TownButton>
      </form>
      <p className="auth-foot">
        Lembrou a senha?{" "}
        <Link href="/login" className="town-link">
          Voltar para o login
        </Link>
      </p>
    </AuthPanel>
  );
}
