import type { ReactNode } from "react";
import { AuthScene } from "@/features/auth/components/AuthScene";

export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return <AuthScene>{children}</AuthScene>;
}
