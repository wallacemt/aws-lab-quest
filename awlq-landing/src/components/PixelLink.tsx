import type { ComponentProps } from "react";

export function PixelLink({ ghost, className = "", ...props }: ComponentProps<"a"> & { ghost?: boolean }) {
  return <a data-cursor="pointer" className={`pixel-button${ghost ? " pixel-button-ghost" : ""} ${className}`} {...props} />;
}
