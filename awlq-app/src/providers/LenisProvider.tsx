"use client";

import { ReactLenis } from "@/providers/lenis-react-stub";
import type { ReactNode } from "react";

export function LenisProvider({ children }: { children: ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.1, smoothTouch: true, smoothWheel: true }}>
      {children}
    </ReactLenis>
  );
}
