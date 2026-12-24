import type { ComponentPropsWithoutRef } from "react";

type HotspotProps = Omit<ComponentPropsWithoutRef<"a">, "children" | "className" | "aria-label"> & {
  label: string;
  active: boolean;
};

export function Hotspot({ label, active, ...props }: HotspotProps) {
  return (
    <a
      {...props}
      className="act-hotspot"
      aria-label={label}
      data-active={active}
      data-cursor="pointer"
    >
      <span className="act-shop-glow" aria-hidden="true" />
    </a>
  );
}
