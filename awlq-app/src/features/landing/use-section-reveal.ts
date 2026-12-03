"use client";

import { useEffect, useRef } from "react";

/**
 * Marca a seção com `data-reveal="pending"` (invisível até observar)
 * e a torna visível ao entrar no viewport.
 *
 * Fallback seguro: se IntersectionObserver não existir, a seção
 * permanece visível (nunca fica com opacity 0 permanente).
 */
export function useSectionReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") return;

    element.dataset.reveal = "pending";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            element.dataset.reveal = "visible";
            observer.disconnect();
          }
        }
      },
      // Revela um pouco antes de entrar por completo
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}
