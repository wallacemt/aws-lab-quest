import { HTMLAttributes } from "react";

export function PixelCard({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={`rounded-[20px] border-2 border-pixel-border bg-pixel-card p-4 shadow-[0_4px_0_0_var(--pixel-shadow),0_12px_28px_rgb(18_10_42/0.12)] ${className}`}
    />
  );
}
