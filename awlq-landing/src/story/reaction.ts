import type { NimboPose } from "./chapters";

export function reactWithNimbo(pose: NimboPose) {
  window.dispatchEvent(new CustomEvent("nimbo-reaction", { detail: pose }));
}
