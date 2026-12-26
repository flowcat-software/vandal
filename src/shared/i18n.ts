// Rust supplies both languages before the first paint. Changes then arrive
// with the rest of the appearance settings, even on a pre-created overlay.
import { create } from "zustand";
import type { Language as Preference } from "./ipc";
import en from "./locales/en";
import zhCN from "./locales/zh-CN";

export type Language = Exclude<Preference, "system">;

declare global {
  interface Window {
    __VANDAL_SYSTEM_LANGUAGE__?: Language;
    __VANDAL_LANGUAGE__?: Language;
  }
}

const system = typeof window === "undefined" ? "en" : (window.__VANDAL_SYSTEM_LANGUAGE__ ?? "en");
export const useLanguage = create<Language>(() =>
  typeof window === "undefined" ? "en" : (window.__VANDAL_LANGUAGE__ ?? system),
);
export const getLanguage = useLanguage.getState;

export function applyLanguage(preference: Preference = "system"): void {
  const language = preference === "system" ? system : preference;
  useLanguage.setState(language);
}

type Values = Record<string, string | number>;

/** Keep named fields we weren't asked to fill (e.g. {yyyy} in file name examples). */
function format(template: string, values?: Values): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (field, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : field,
  );
}

/** Bind once per language. Only the Settings entry point imports its extra strings. */
export function createTranslations<K extends string>(
  catalogs: Record<Language, Record<K, string>>,
) {
  const bind = (messages: Record<K, string>) => (key: K, values?: Values) =>
    format(messages[key] ?? catalogs.en[key], values);
  const tEnglish = bind(catalogs.en);
  const translations: Record<Language, typeof tEnglish> = {
    en: tEnglish,
    "zh-CN": bind(catalogs["zh-CN"]),
  };
  const translator = (lang: Language) => translations[lang] ?? tEnglish;
  // Read the current language at call time for asynchronous actions and errors.
  const t = (key: K, values?: Values) => translator(getLanguage())(key, values);
  function useTranslation() {
    return translator(useLanguage());
  }
  return { t, tEnglish, useTranslation, translator };
}

export const { t, tEnglish, useTranslation, translator } = createTranslations({
  en,
  "zh-CN": zhCN,
});
export type Translate = typeof t;
export type MessageKey = keyof typeof en;
