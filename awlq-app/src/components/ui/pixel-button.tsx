"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

export type PixelButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive"
  | "warning"
  | "info"
  | "default"
  | "danger"
  | "danger-solid";

type PixelButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: PixelButtonVariant;
};

const variantClassMap: Record<PixelButtonVariant, string> = {
  primary:
    "bg-[var(--pixel-primary)] text-[var(--pixel-on-primary)] border-[color-mix(in_srgb,var(--pixel-primary)_62%,#000)]",
  secondary:
    "bg-[var(--pixel-accent)] text-[var(--pixel-on-accent)] border-[color-mix(in_srgb,var(--pixel-accent)_62%,#000)]",
  ghost:
    "bg-[var(--pixel-card)] text-[var(--pixel-text)] border-[var(--pixel-border)] hover:bg-[var(--pixel-muted)]",
  destructive: "bg-red-700 text-white border-red-950",
  warning: "bg-amber-500 text-black border-amber-800",
  info: "bg-blue-700 text-white border-blue-950",
  default: "bg-pixel-card text-pixel-text border-pixel-border hover:bg-[var(--pixel-muted)]",
  danger:
    "bg-transparent text-[var(--pixel-danger)] border-[var(--pixel-danger)] hover:bg-[var(--pixel-danger)] hover:text-[var(--pixel-on-danger)]",
  "danger-solid":
    "bg-[var(--pixel-danger)] text-[var(--pixel-on-danger)] border-[color-mix(in_srgb,var(--pixel-danger)_62%,#000)]",
};

export const PixelButton = forwardRef<HTMLButtonElement, PixelButtonProps>(function PixelButton(
  { className = "", variant = "primary", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      {...props}
      className={`inline-flex items-center justify-center gap-2 min-h-10 rounded-[14px] border-2 border-b-4 px-4 py-2 font-mono text-xs uppercase tracking-wide transition-[transform,background-color,box-shadow,color] duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgb(18_10_42/0.2)] active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none ${variantClassMap[variant]} ${className}`}
    />
  );
});
