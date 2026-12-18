import { useEffect, useRef, useState } from "react";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { gsap, ScrollTrigger, reducedMotion } from "../smooth-scroll";
import { Art, artUrl } from "../components/art";
import { decodeArt } from "../components/Sprite";
import { useI18n } from "../i18n";
import { chapters, nimboSheets, type NimboPose } from "./chapters";
import { NimboSprite } from "./NimboSprite";

gsap.registerPlugin(MotionPathPlugin);

const path = MotionPathPlugin.cacheRawPathMeasurements(
  MotionPathPlugin.getRawPath("M 0,0 C 14,0 21,-20 42,-20 S 83,0 100,0"),
);

export function Companion() {
  const { t } = useI18n();
  const root = useRef<HTMLButtonElement>(null);
  const action = useRef<(pose: NimboPose, next?: NimboPose) => void>(() => {});
  const [display, setDisplay] = useState<{ chapter: number; pose: NimboPose; frame?: number }>({ chapter: 0, pose: "sleep" });

  useEffect(() => {
    if (!root.current || reducedMotion()) return;
    const button: HTMLButtonElement = root.current;
    let chapter = 0;
    let intro = true;
    let reacting = false;
    let idleTimer = 0;
    let poseTimer = 0;
    let settleTimer = 0;
    let travel = 0;
    let jumped = false;
    let initialized = false;
    let lastPosition = "";
    let scenes: { top: number; bottom: number }[] = [];
    let anchors: { chapter: number; x: number; y: number }[] = [];
    const clamp = gsap.utils.clamp(0, 1);

    function measure() {
      scenes = [...document.querySelectorAll(".chapter-stage, .arena-pin, .feature-layout, .final-content, #rodape")].map((scene) => {
        const bounds = scene.getBoundingClientRect();
        return { top: bounds.top + window.scrollY, bottom: bounds.bottom + window.scrollY };
      });
      anchors = [...document.querySelectorAll<HTMLElement>("[data-chapter] .story-anchor")].map((anchor) => {
        const box = anchor.getBoundingClientRect();
        return {
          chapter: Number(anchor.closest<HTMLElement>("[data-chapter]")!.dataset.chapter),
          x: box.left + box.width / 2,
          y: box.top + window.scrollY + 116,
        };
      });
      update();
    }
    const preloaded = new Set<NimboPose>();

    function preload(pose: NimboPose) {
      if (preloaded.has(pose)) return;
      preloaded.add(pose);
      void decodeArt(artUrl(`nimbo/${pose}`)).catch(() => {});
    }

    function show(pose: NimboPose, frame?: number) {
      setDisplay((current) => current.chapter === chapter && current.pose === pose && current.frame === frame
        ? current : { chapter, pose, frame });
    }

    function rest() {
      const poses = chapters[chapter].poses;
      show((chapter === 0 ? "idle-blink" : poses[travel > 0.42 ? poses.length - 1 : 0]));
    }

    function idle() {
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => action.current("yawn", "sleep"), 6200);
    }

    action.current = (pose, next) => {
      clearTimeout(poseTimer);
      clearTimeout(settleTimer);
      reacting = true;
      show(pose, pose === "look" ? 2 : undefined);
      poseTimer = window.setTimeout(() => {
        reacting = false;
        if (next === "sleep") show(next);
        else if (next) action.current(next);
        else rest();
      }, nimboSheets[pose][1] || 680);
      if (next !== "sleep" && pose !== "sleep") idle();
    };

    function update(trigger?: ScrollTrigger) {
      if (!anchors.length) return;
      const height = innerHeight;
      const scroll = window.scrollY;
      const dockY = height - 88;
      const dockX = innerWidth - (innerWidth < 560 ? 67 : 96);
      const landingY = height * 0.72;
      const index = anchors.map(({ y }) => y - scroll <= landingY).lastIndexOf(true);
      const current = Math.max(0, index);
      const before = anchors[current];
      const after = anchors[current + 1];
      const beforeY = before.y - scroll;
      const afterY = after ? after.y - scroll : Infinity;
      const leave = clamp((height * 0.33 - beforeY) / (height * 0.18));
      const approach = clamp((height * 0.93 - afterY) / (height * 0.21)) * leave;
      const nextChapter = before.chapter;
      const arriving = approach > 0 && after;
      const point = MotionPathPlugin.getPositionOnPath(path, arriving ? approach : leave);
      const blend = point.x / 100;
      const startX = arriving ? dockX : before.x;
      const targetX = arriving ? after.x : dockX;
      const startY = arriving ? dockY : Math.min(dockY, beforeY);
      const targetY = arriving ? afterY : dockY;
      const x = Math.max(64, Math.min(innerWidth - 64, startX + (targetX - startX) * blend));
      const y = startY + (targetY - startY) * blend;
      const position = `translate3d(${Math.round(x - 64)}px,${Math.round(y + point.y - 116)}px,0)`;
      if (position !== lastPosition) {
        lastPosition = position;
        button.style.transform = position;
      }
      if (trigger && (leave > 0 || approach > 0)) button.style.setProperty("--facing", trigger.direction === -1 ? "-1" : "1");
      else button.style.setProperty("--facing", "1");
      button.classList.toggle("is-at-scene", scenes.some(({ top, bottom }) => top - scroll < dockY && bottom - scroll > height * .5));
      button.classList.toggle("is-at-hero", nextChapter === 0 && leave < 0.95);
      button.classList.toggle("is-docked", leave > 0.95 && approach === 0);
      travel = leave;

      if (nextChapter !== chapter || !initialized) {
        const previous = chapter;
        chapter = nextChapter;
        initialized = true;
        [...chapters[chapter].poses, ...(chapters[chapter + 1]?.poses ?? [])].forEach(preload);
        if (chapter !== previous) {
          intro = false;
          jumped = false;
          const pose = chapters[chapter].poses[0];
          clearTimeout(poseTimer);
          reacting = false;
          if (chapter === 7) action.current("cheer");
          else if (chapter === 6) action.current("dance", "levelup");
          else if (chapter === 2 || chapter === 3) action.current(pose);
          else show(pose);
        }
      }

      if (!trigger || intro) return;
      idle();
      if (reacting) return;
      const speed = Math.abs(trigger.getVelocity());
      if (chapter === 2 && approach > 0.5 && speed > 500 && !jumped) {
        jumped = true;
        action.current("jump");
        return;
      }
      if (chapter !== 0 && chapter < 7 && speed > 450 && (leave > 0.5 || approach > 0.1)) {
        show(speed > 1250 ? "run" : "walk");
      }
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(rest, 130);
    }

    function syncPosition() {
      if (document.visibilityState !== "visible") return;
      requestAnimationFrame(() => {
        if (!button.isConnected) return;
        ScrollTrigger.refresh();
        update();
      });
    }

    const context = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: measure });
    });
    document.addEventListener("visibilitychange", syncPosition);
    window.addEventListener("focus", syncPosition);
    window.addEventListener("pageshow", syncPosition);
    measure();
    if (chapter === 0) {
      const wake = () => {
        if (!intro) return;
        intro = false;
        action.current("wake", "wave");
      };
      poseTimer = window.setTimeout(wake, 170);
    } else idle();

    const react = (event: Event) => {
      const pose = (event as CustomEvent<NimboPose>).detail;
      action.current(pose, pose === "hit" && chapter === 5 ? "sad" : undefined);
    };
    window.addEventListener("nimbo-reaction", react);
    return () => {
      context.revert();
      clearTimeout(idleTimer);
      clearTimeout(poseTimer);
      clearTimeout(settleTimer);
      window.removeEventListener("nimbo-reaction", react);
      document.removeEventListener("visibilitychange", syncPosition);
      window.removeEventListener("focus", syncPosition);
      window.removeEventListener("pageshow", syncPosition);
      action.current = () => {};
    };
  }, []);

  if (reducedMotion()) return null;
  return (
    <button ref={root} className="story-companion" type="button" aria-label={t("poke")} data-cursor="pointer"
      onClick={() => action.current("poke")} onFocus={() => action.current("wave")}
      onPointerEnter={(event) => { if (event.pointerType !== "touch") action.current("look"); }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const frame = Math.min(4, Math.max(0, Math.floor((event.clientX - box.left) / box.width * 5)));
        setDisplay((current) => current.pose === "look" && current.frame !== frame ? { ...current, frame } : current);
      }}>
      <Art upgrade="nimboShadow" className="nimbo-shadow" />
      <NimboSprite pose={display.pose} level={chapters[display.chapter].level} frame={display.frame} eager />
    </button>
  );
}
