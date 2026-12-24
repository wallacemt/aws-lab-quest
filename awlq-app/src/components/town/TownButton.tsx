import type { ComponentProps } from "react";
import "./town.css";

type TownButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "quiet";
  busy?: boolean;
};

export function TownButton({ variant = "primary", busy, disabled, ...props }: TownButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className="town-button"
      data-variant={variant}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    />
  );
}
