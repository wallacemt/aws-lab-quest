import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import pt from "./pt-BR";
import en from "./en";
import es from "./es";

import { detectLocale, type Locale } from "./locale";
export { languages, type Locale } from "./locale";
export type Message = keyof typeof pt;
const messages: Record<Locale, Record<Message, string>> = { "pt-BR": pt, en, es };

function initialLocale() {
  let saved = null;
  try {
    saved = localStorage.getItem("awlq-language");
  } catch {
    /* Armazenamento restrito. */
  }
  const preferences = navigator.languages.length ? navigator.languages : [navigator.language];
  return detectLocale(saved, preferences, Intl.DateTimeFormat().resolvedOptions().timeZone);
}

function formatters(lang: Locale) {
  const t = (key: Message, values: Record<string, string | number> = {}) =>
    messages[lang][key].replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));
  return {
    t,
    number: new Intl.NumberFormat(lang),
    date: new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }),
    relative: new Intl.RelativeTimeFormat(lang, { numeric: "auto" }),
  };
}

const I18n = createContext<
  { lang: Locale; setLang(language: Locale): void } & ReturnType<typeof formatters>
>({
  lang: "en",
  setLang: () => {},
  ...formatters("en"),
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, select] = useState(initialLocale);
  const value = useMemo(
    () => ({
      lang,
      ...formatters(lang),
      setLang(language: Locale) {
        select(language);
        try {
          localStorage.setItem("awlq-language", language);
        } catch {
          /* Armazenamento restrito. */
        }
      },
    }),
    [lang],
  );
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = value.t("title");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", value.t("description"));
  }, [lang, value]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n() {
  return useContext(I18n);
}
