import { useArt } from "../art";
import { Sprite } from "./art";
import { resetTilt, tilt } from "./tilt";

export type PortalKind = "signup" | "login" | "changelog" | "github" | "privacy";

const frames = { signup: 0, login: 1, changelog: 2, github: 3, privacy: 4 };

export function Portal({ kind, href, children, night = false }: { kind: PortalKind; href: string; children: string; night?: boolean }) {
  const portal = useArt()("footerPortals");
  return <a className={`portal pixel-frame${night ? " portal-night" : ""}`} href={href} data-cursor="pointer"
    onPointerMove={tilt} onPointerLeave={resetTilt}>
    {night && portal.name ? <Sprite name={portal.name} frame={frames[kind]} fluid />
      : <Sprite name={`portals/portal-${kind}`} width={160} columns={4} duration={400} />}
    <span>{children}</span><span aria-hidden="true" className="portal-arrow">↗</span>
  </a>;
}
