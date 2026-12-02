"use client";

import type { ReactNode } from "react";

// Stub local do módulo `lenis/react` — a dependência externa `lenis` não pôde
// ser instalada neste ambiente (restrição de sandbox). Este componente aceita a
// mesma API pública que o ReactLenis expõe (root, options, children) e apenas
// renderiza as crianças sem scroll suave, permitindo que o código compile.
// Quando a dependência `lenis` estiver disponível, basta substituir este arquivo
// pela importação direta de "lenis/react".
export function ReactLenis({
  children,
  root,
  options,
}: {
  children?: ReactNode;
  root?: boolean;
  options?: Record<string, unknown>;
}): ReactNode {
  return <>{children}</>;
}
