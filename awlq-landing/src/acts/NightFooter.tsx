import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useI18n, type Message } from "../i18n";
import { ScrollTrigger } from "../smooth-scroll";
import { appLink, type LandingStats } from "../services/landing-api";
import { WINDOWS_DESKTOP, WINDOWS_MOBILE } from "./footer-windows";

const ART = "/art/v9/scenes/";
// Tábuas da placa do morro (desktop; no celular viram só os links das colunas).
const BOARDS = [31.7, 40.3, 48.8] as const;
const FIREFLIES = [
  [8, 30, 0],
  [22, 70, 3],
  [38, 45, 6],
  [55, 80, 2],
  [68, 35, 5],
  [82, 65, 1],
  [93, 50, 4],
] as const;
// Fração das janelas que fica acesa no fim: "quem ainda estuda".
const AWAKE = 0.12;

function Windows({ list, kind }: { list: readonly (readonly number[])[]; kind: "d" | "m" }) {
  return (
    <>
      {list.map(([x, y, w, h], index) => (
        <i
          key={index}
          className={`foot-window foot-window-${kind}`}
          data-order={(index * 37) % list.length}
          style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` } as CSSProperties}
        />
      ))}
    </>
  );
}

/**
 * Rodapé noturno: depois do café, a cidade vai dormir. Com a rolagem as janelas apagam uma a uma
 * (algumas ficam acesas), o Nimbo ronca numa nuvem e acorda com o ponteiro, uma estrela cadente
 * cruza o céu e dá "+10 XP" ao clique, e a placa do morro aponta para os links principais.
 */
export function NightFooter({ version, stats }: { version?: string; stats?: LandingStats }) {
  const { t, number } = useI18n();
  const root = useRef<HTMLElement>(null);
  const [wish, setWish] = useState(0);
  const [awake, setAwake] = useState(false);
  const github = import.meta.env.VITE_GITHUB_URL || "https://github.com/wallacemt/aws-lab-quest";

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const groups = (["d", "m"] as const).map((kind) => [
      ...node.querySelectorAll<HTMLElement>(`.foot-window-${kind}`),
    ]);
    const draw = (progress: number) => {
      for (const windows of groups) {
        const off = Math.floor(progress * (1 - AWAKE) * windows.length);
        windows.forEach((win) => {
          win.dataset.off = String(Number(win.dataset.order) < off);
        });
      }
      node.style.setProperty("--sleep", progress.toFixed(3));
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(1);
      return;
    }
    const trigger = ScrollTrigger.create({
      trigger: node,
      start: "top bottom",
      end: "bottom bottom",
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => draw(self.progress),
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    if (!wish) return;
    const timer = setTimeout(() => setWish(0), 1400);
    return () => clearTimeout(timer);
  }, [wish]);

  const columns: {
    title: Message;
    links: { label: string; href: string; external?: boolean }[];
  }[] = [
    {
      title: "v9FootProduct",
      links: [
        { label: t("v9FootSimulados"), href: appLink("/simulado") },
        { label: t("v9TowerFlashcards"), href: appLink("/flashcards") },
        { label: t("v9LabsTag"), href: appLink("/lab") },
        { label: t("v9Mentor"), href: appLink("/mentor") },
      ],
    },
    {
      title: "v9FootProject",
      links: [
        {
          label: `${t("changelog")}${version ? ` v${version.replace(/^v/i, "")}` : ""}`,
          href: appLink("/changelog"),
        },
        { label: "GitHub", href: github, external: true },
        { label: t("v9FootReview"), href: appLink("/avaliar") },
      ],
    },
    {
      title: "v9FootAccount",
      links: [
        { label: t("v9FootRegister"), href: appLink("/register") },
        { label: t("login"), href: appLink("/login") },
        { label: t("privacy"), href: appLink("/privacidade") },
      ],
    },
  ];
  const boards = [
    { label: t("changelog"), href: appLink("/changelog") },
    { label: "GitHub", href: github, external: true },
    { label: t("login"), href: appLink("/login") },
  ];

  return (
    <footer ref={root} className="v9-footer night-footer" id="rodape" aria-label={t("footer")}>
      <div className="foot-fade" aria-hidden="true" />
      <div className="foot-art">
        <picture>
          <source
            media="(max-width: 760px)"
            srcSet={`${ART}footer-night-mobile.webp`}
            width={1536}
            height={1476}
          />
          <img
            src={`${ART}footer-night.webp`}
            width={2752}
            height={902}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </picture>
        <div className="foot-windows" aria-hidden="true">
          <Windows list={WINDOWS_DESKTOP} kind="d" />
          <Windows list={WINDOWS_MOBILE} kind="m" />
        </div>
        <button
          type="button"
          className="foot-star"
          aria-label={t("v9FootStar")}
          onClick={() => setWish((value) => value + 1)}
          data-cursor="pointer"
        >
          <img src={`${ART}shooting-star.webp`} width={192} height={48} alt="" loading="lazy" />
        </button>
        {wish > 0 && (
          <span key={wish} className="foot-wish act-pixel" role="status">
            {t("v9FootWish")}
          </span>
        )}
        <button
          type="button"
          className="foot-nimbo"
          data-awake={awake}
          aria-label={t("v9FootNimbo")}
          data-cursor="pointer"
          onPointerEnter={() => setAwake(true)}
          onPointerLeave={() => setAwake(false)}
          onFocus={() => setAwake(true)}
          onBlur={() => setAwake(false)}
        >
          <img
            src={`${ART}nimbo-sleep-cloud.webp`}
            width={256}
            height={256}
            alt=""
            loading="lazy"
          />
          <span className="foot-zzz act-pixel" aria-hidden="true">
            <i>z</i>
            <i>z</i>
            <i>Z</i>
          </span>
          <span className="foot-hello" aria-hidden="true">
            {t("v9FootHello")}
          </span>
        </button>
        <nav className="foot-boards" aria-label={t("footerNav")}>
          {boards.map((board, index) => (
            <a
              key={board.label}
              className="act-pixel"
              href={board.href}
              style={{ top: `${BOARDS[index]}%`, "--i": index } as CSSProperties}
              data-cursor="pointer"
              {...(board.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {board.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="foot-body">
        <div className="foot-brand">
          <a className="v9-footer-logo" href="#inicio" data-cursor="pointer" aria-label={t("home")}>
            <img
              src="/brand/lq-on-dark.webp"
              width={216}
              height={72}
              alt="Lab Quest"
              loading="lazy"
              decoding="async"
            />
          </a>
          <p className="foot-night">{t("v9FootNight")}</p>
          {stats && stats.users > 0 && (
            <p className="foot-awake">
              <i aria-hidden="true" />
              {t("v9FootPlayers").replace("{n}", number.format(stats.users))}
            </p>
          )}
        </div>
        {columns.map((column) => (
          <nav key={column.title} className="foot-col" aria-label={t(column.title)}>
            <h2 className="act-pixel">{t(column.title)}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    data-cursor="pointer"
                    {...(link.external
                      ? {
                          target: "_blank",
                          rel: "noopener noreferrer",
                          "aria-label": `${link.label} · ${t("newTab")}`,
                        }
                      : {})}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <p className="foot-legal">
          {t("independent")} · © {new Date().getFullYear()} Lab Quest
        </p>
      </div>
      <div className="foot-flies" aria-hidden="true">
        {FIREFLIES.map(([x, y, delay]) => (
          <img
            key={x}
            src={`${ART}firefly.webp`}
            width={32}
            height={32}
            alt=""
            loading="lazy"
            style={{ left: `${x}%`, top: `${y}%`, "--d": `${delay}s` } as CSSProperties}
          />
        ))}
      </div>
    </footer>
  );
}
