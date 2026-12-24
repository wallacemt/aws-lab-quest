"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";

const CONSENT_KEY = "cookieConsent";
const subscribe = () => () => undefined;

export function CookieBanner() {
  const [accepted, setAccepted] = useState(false);
  // No servidor e na hidratação o aviso não aparece, para o HTML dos dois lados ser igual.
  const pending = useSyncExternalStore(
    subscribe,
    () => !localStorage.getItem(CONSENT_KEY),
    () => false,
  );

  function handleAccept() {
    localStorage.setItem(CONSENT_KEY, "true");
    setAccepted(true);
  }

  if (accepted || !pending) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-4xl rounded-3xl border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] px-5 py-4 shadow-[0_4px_0_0_var(--pixel-shadow),0_14px_36px_rgb(18_10_42/0.24)] md:flex md:items-center md:justify-between"
    >
      <p className="mb-3 font-reading text-[15px] text-[var(--pixel-text)] md:mb-0 md:mr-6">
        Este site usa cookies essenciais de sessão para autenticação e funcionamento da plataforma.
        Nenhum cookie de rastreamento ou publicidade é utilizado.{" "}
        <Link href="/privacidade" className="font-semibold text-[var(--pixel-primary)] underline">
          Saiba mais
        </Link>
        .
      </p>
      <button
        type="button"
        onClick={handleAccept}
        className="min-h-11 shrink-0 rounded-full border-b-4 border-[color-mix(in_srgb,var(--pixel-primary)_62%,#000)] bg-[var(--pixel-primary)] px-6 font-reading text-[15px] font-extrabold text-[var(--pixel-on-primary)]"
      >
        Entendido
      </button>
    </div>
  );
}
