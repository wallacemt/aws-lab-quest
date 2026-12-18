import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Scene } from "../components/Scene";
import { PixelLink } from "../components/PixelLink";
import { Art, Sprite } from "../components/art";
import { borderArt, useArt, type ArtKey } from "../art";
import { decodeArt } from "../components/Sprite";
import { useInView } from "../hooks/useInView";
import { useI18n, type Message } from "../i18n";
import { appLink, type LandingFeature } from "../services/landing-api";
import { gsap, reducedMotion } from "../smooth-scroll";
import { anchors } from "../story/anchors";
import { NimboSprite } from "../story/NimboSprite";
import { reactWithNimbo } from "../story/reaction";

const poses = { idle: ["bossIdle", 6, 850], hit: ["bossHit", 4, 420], attack: ["bossAttack", 6, 720], defeat: ["bossDefeat", 8, 900] } as const;
type Pose = keyof typeof poses;
const fullHp = 3;

function eyesPosition(sheet: string, frame: number) {
  const idle = anchors["arena/boss-idle"][0];
  const [x, , center] = anchors[sheet]?.[frame] ?? idle;
  return [x - idle[0], center - idle[2]] as const;
}

export function Arena({ feature }: { feature?: LandingFeature }) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLSpanElement>(null);
  const visible = useInView(root, "600px");
  const [hp, setHp] = useState(fullHp);
  const [pose, setPose] = useState<Pose>("idle");
  const [message, setMessage] = useState<Message | null>(null);
  const busy = useRef(false);
  const art = useArt();
  const { t, number } = useI18n();
  const phase2 = hp > 0 && hp < fullHp / 2;
  const [key, columns, duration] = poses[pose];
  const boss = art(phase2 && pose === "idle" && art("phase2").available ? "phase2" : key);
  const stage = art("arena");
  const v4 = art("arenaWide").available || art("arenaTall").available;
  const foreground = art("arenaForeground");
  const flashUrls = (["flash1", "flash2", "flash3", "flash4"] as const).map((flash) => art(flash).url).filter(Boolean).join(" ");
  const [flash, setFlash] = useState<string>();
  const bolt = art("bolt"), loot = art("loot"), digits = art("damage");
  const hpFrame = art("hpFrame"), hpFill = art("hpFill");
  const still = reducedMotion();
  const poseDuration = boss.meta?.duration_ms || duration;
  const spriteUrls = (["bossIdle", "bossHit", "bossAttack", "bossDefeat", "phase2"] as const)
    .map((id) => art(id).url).filter(Boolean).join(" ");
  const bossAnchor = boss.meta?.anchor;
  const actorStyle = bossAnchor && boss.meta ? {
    "--boss-origin-x": `${bossAnchor.x / boss.meta.frame_width * 100}%`,
    "--boss-origin-y": `${bossAnchor.y / boss.meta.frame_height * 100}%`,
  } as CSSProperties : undefined;
  const critical = hp === 0;
  const crit = art("crit");

  useEffect(() => {
    if (!visible) return;
    for (const url of spriteUrls.split(" ").filter(Boolean)) void decodeArt(url).catch(() => {});
  }, [visible, spriteUrls]);

  useEffect(() => {
    if (!visible || !v4 || !flashUrls) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const urls = flashUrls.split(" ");
    let index = 0;
    let end = 0;
    const cycle = window.setInterval(() => {
      if (motion.matches || document.hidden) return;
      setFlash(urls[index++ % urls.length]);
      end = window.setTimeout(() => setFlash(undefined), 360);
    }, 7900);
    return () => { clearInterval(cycle); clearTimeout(end); };
  }, [visible, v4, flashUrls]);

  useEffect(() => {
    if (pose === "idle") return;
    const timer = window.setTimeout(() => {
      if (pose === "defeat") { setHp(fullHp); setMessage("round"); }
      if (pose === "hit" && hp === 1 && !still) { setPose("attack"); return; }
      busy.current = false;
      setPose("idle");
    }, pose === "defeat" ? poseDuration + 1250 : (still ? 350 : poseDuration + 610));
    return () => clearTimeout(timer);
  }, [pose, hp, poseDuration, still]);

  useLayoutEffect(() => {
    if (!scene.current || still || hp === fullHp) return;
    const shake = gsap.fromTo(scene.current, { x: -3 }, { x: 0, duration: .095, repeat: 2, yoyo: true, clearProps: "x" });
    return () => { shake.revert(); };
  }, [hp, still]);

  function hit() {
    if (busy.current || hp === 0) return;
    busy.current = true;
    const remaining = hp - 1;
    setHp(remaining);
    setPose(remaining ? "hit" : "defeat");
    setMessage(remaining ? "hit" : "defeat");
    reactWithNimbo(remaining ? "attack" : "cheer");
  }

  function trackBoss(sheet: string, frame: number) {
    const body = anchors[sheet]?.[frame];
    if (fx.current) fx.current.style.translate = "";
    if (!body) return;
    if (fx.current) fx.current.style.translate = `${Math.round((body[0] - 96) / 2)}px ${Math.round((body[2] - 96) / 2)}px`;
  }

  function plate(id: ArtKey) { return visible ? borderArt(art(id)) : undefined; }

  return <section className={`chapter chapter-6 arena-pin${v4 ? " arena-v4" : ""}`} id="arena" data-chapter={5} aria-labelledby="arena-title">
    <div ref={root} className={`arena-game${phase2 ? " phase-two" : ""}`} data-hp={hp}
      style={visible && !v4 && stage.url ? { "--arena-scene": stage.imageSet } as CSSProperties : undefined}>
      {v4 ? <Scene className="arena-v4-scene" wide="arenaWide" tall="arenaTall" />
        : visible && <Art className="arena-background" upgrade="arena" width={1920} height={1080} />}
      {visible && flash && <Art name={flash} className="arena-flash" /> }
      <div className="boss-status">
        <div className="boss-label" style={plate("nameplate")}><strong>{t("bossName")}</strong>{phase2 && <span>{t("phase2")}</span>}<span>{number.format(hp)}/{number.format(fullHp)}</span></div>
        <div className={`boss-hp${visible && hpFrame.available && hpFill.available ? " is-v3" : ""}`} role="meter" aria-label={t("hp")} aria-valuemin={0} aria-valuemax={fullHp} aria-valuenow={hp}
          style={{ backgroundImage: visible && hpFrame.url ? hpFrame.imageSet : undefined }}>
          <span style={{ clipPath: `inset(0 ${100 - hp / fullHp * 100}% 0 0)`, backgroundImage: visible && hpFill.url ? hpFill.imageSet : undefined }} />
        </div>
        {hp < fullHp && <p className="boss-combo pixel-label" style={plate("combo")}>{t("combo", { n: number.format(fullHp - hp) })}</p>}
      </div>
      <div className="arena-battlefield" ref={scene}>
        {!v4 && <>
          <Art className="arena-platform" upgrade="platform" />
          <Art className="arena-platform arena-platform-boss" upgrade="platform" />
        </>}
        <div className="arena-nimbo"><NimboSprite pose={pose === "defeat" ? "cheer" : pose === "hit" ? "attack" : pose === "attack" ? "hit" : "idle-blink"} level={5} /></div>
        <button type="button" className="boss-target" data-cursor="pointer" aria-label={t("strike")} aria-disabled={pose !== "idle"} onClick={hit}>
          <span className="boss-actor" style={actorStyle}>
            <Sprite className={`boss-body${boss.available ? " is-xl" : ""}`} name={boss.name!} width={192}
              columns={columns} duration={duration} once={pose !== "idle"}
              overlay={!boss.available && pose === "idle" ? { name: "arena/boss-eyes", columns: 5, frame: 4, position: eyesPosition } : undefined}
              onFrame={trackBoss} />
          </span>
        </button>
        {pose === "hit" || pose === "defeat" ? <span className="boss-fx-anchor" ref={fx}>
          <Sprite key={hp} name={loot.name && pose === "defeat" ? loot.name : "fx/sparkle-burst"} width={96}
            columns={pose === "defeat" ? 8 : 6} duration={930} once className="boss-particles" />
          <span className="boss-damage pixel-label" aria-hidden="true">{critical && crit.available && <Art upgrade="crit" />}{digits.name ? <Sprite name={digits.name} width={16} height={24} columns={10} frame={1} /> : `−${number.format(1)}`}</span>
        </span> : null}
        {!still && (pose === "hit" || pose === "defeat") && bolt.name && <Sprite key={hp} name={bolt.name} width={64} columns={6} duration={420} className={`arena-bolt${bolt.available ? "" : " is-lightning"}`} />}
        {pose === "attack" && !still && <Sprite name="arena/fx-boss-lightning" width={256} height={128} columns={4} duration={720} once className="arena-counter" />}
      </div>
      {v4 && foreground.name && <Art name={foreground.name} className="arena-foreground" />}
      <div className="arena-copy">
        <div>
          <p className="pixel-label readable-label">{t("chapter", { n: 6 })}</p>
          <h2 id="arena-title">{t("arenaTitle")}</h2>
          <p className="boss-message" role="status">{t(message ?? "arenaHow", { n: number.format(hp), max: number.format(fullHp) })}</p>
        </div>
        <PixelLink href={appLink(feature?.href ?? "/arena")}>{t("arenaOpen")}</PixelLink>
      </div>
    </div>
  </section>;
}
