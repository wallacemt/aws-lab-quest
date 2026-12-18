import type { PointerEvent } from "react";
import { reducedMotion } from "../smooth-scroll";

export function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === "touch" || reducedMotion()) return;
  const { currentTarget, clientX, clientY } = event;
  const rect = currentTarget.getBoundingClientRect();
  const x = (clientX - rect.left) / rect.width;
  const y = (clientY - rect.top) / rect.height;
  currentTarget.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
  currentTarget.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
  currentTarget.style.setProperty("--gx", `${x * 100}%`);
  currentTarget.style.setProperty("--gy", `${y * 100}%`);
}

export function resetTilt({ currentTarget }: PointerEvent<HTMLElement>) {
  for (const property of ["--rx", "--ry", "--gx", "--gy"]) currentTarget.style.removeProperty(property);
}
