import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { languages, useI18n, type Locale } from "../i18n";

const languageNames: Record<Locale, string> = {
  "pt-BR": "Português",
  en: "English",
  es: "Español",
};
const code = (locale: Locale) => locale.slice(0, 2).toUpperCase();

export function LangMenu() {
  const { t, lang, setLang } = useI18n();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number>();
  const open = active !== undefined;
  const selected = languages.indexOf(lang);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!event.composedPath().includes(root.current!)) setActive(undefined);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function choose(index: number) {
    setLang(languages[index]);
    setActive(undefined);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        if (active === undefined) setActive(selected);
        else choose(active);
        break;
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive(
          active === undefined ? selected : (active + step + languages.length) % languages.length,
        );
        break;
      }
      case "Home":
      case "End":
        if (!open) break;
        event.preventDefault();
        setActive(event.key === "Home" ? 0 : languages.length - 1);
        break;
      case "Escape":
        if (!open) break;
        event.preventDefault();
        event.stopPropagation();
        setActive(undefined);
        break;
      case "Tab":
        setActive(undefined);
        break;
    }
  }

  return (
    <div className="act-lang" ref={root}>
      <button
        type="button"
        className="act-lang-trigger act-pixel"
        role="combobox"
        aria-label={t("language")}
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={(event) => {
          event.currentTarget.focus();
          setActive(open ? undefined : selected);
        }}
        onBlur={() => setActive(undefined)}
        onKeyDown={onKeyDown}
        data-cursor="pointer"
      >
        <span lang={lang}>{code(lang)}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div
        id={id}
        className="act-lang-list"
        role="listbox"
        aria-label={t("language")}
        hidden={!open}
      >
        {languages.map((locale, index) => (
          <div
            key={locale}
            id={`${id}-${index}`}
            role="option"
            lang={locale}
            aria-selected={locale === lang}
            data-highlighted={active === index}
            data-cursor="pointer"
            onPointerMove={() => setActive(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            <span>{languageNames[locale]}</span>
            <span className="act-pixel" aria-hidden="true">
              {code(locale)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
