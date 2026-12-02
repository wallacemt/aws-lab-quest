"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { ThemeApplier } from "@/components/ThemeApplier";
import { LenisProvider } from "@/providers/LenisProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <ThemeApplier />
      <LenisProvider>{children}</LenisProvider>
      <Toaster
        position="top-center"
        toastOptions={{ unstyled: true, classNames: { toast: "" } }}
        gap={8}
      />
    </ThemeProvider>
  );
}
