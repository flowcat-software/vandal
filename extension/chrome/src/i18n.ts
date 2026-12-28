// The manifest and browser shortcuts always use Chrome's language. For our
// own pages and captures an explicit choice can override it. Both paths use
// the same bundled Chrome messages, with no web-accessible resources.
import type english from "../public/_locales/en/messages.json";

// Use each language's own name so the choice stays recognizable in any locale.
export const LANGUAGES = {
  en: "English",
  "zh-CN": "简体中文",
} as const;
type Locale = keyof typeof LANGUAGES;
export type Language = "system" | Locale;
export type MessageKey = keyof typeof english;
export type Translate = (key: MessageKey, ...args: string[]) => string;
export interface I18n {
  lang: Locale;
  t: Translate;
}

function locale(value: unknown): Locale {
  return typeof value === "string" && Object.hasOwn(LANGUAGES, value) ? (value as Locale) : "en";
}

/** Missing settings get "system" from DEFAULTS. An unknown saved value
 *  shouldn't affect any other preference or become a resource path. */
export function languageChoice(value: unknown): Language {
  return value === "system" ? value : locale(value);
}

interface Message {
  message: string;
  placeholders?: Record<string, { content: string }>;
}

/** Our Chrome placeholders use named references to $1, $2, etc. Substitute
 *  just once: a page title or a path can itself contain dollar signs. */
export function formatMessage(entry: Message, args: string[]): string {
  return entry.message.replace(/\$(\$|(\w+)\$)/g, (_, token: string, name: string) => {
    if (token === "$") return "$";
    const position = entry.placeholders?.[name.toLowerCase()]?.content.slice(1);
    return args[Number(position) - 1] ?? "";
  });
}

type Catalog = Record<MessageKey, Message>;
const catalogs = new Map<Locale, Promise<Catalog>>();

function loadCatalog(lang: Locale): Promise<Catalog> {
  const path = `_locales/${lang.replace("-", "_")}/messages.json`;
  return fetch(chrome.runtime.getURL(path)).then((response) => response.json());
}

/** Chrome already loaded the browser's catalog (or the English default).
 *  Only a manual override needs to read another file from the extension. */
export async function getI18n(preference: Language): Promise<I18n> {
  const browser = locale(chrome.i18n.getMessage("languageTag"));
  const native: Translate = (key, ...args) => chrome.i18n.getMessage(key, args);
  const choice = languageChoice(preference);
  if (choice === "system" || choice === browser) return { lang: browser, t: native };

  let pending = catalogs.get(choice);
  if (!pending) {
    pending = loadCatalog(choice);
    catalogs.set(choice, pending);
  }
  try {
    const messages = await pending;
    const t: Translate = (key, ...args) =>
      messages[key]?.message ? formatMessage(messages[key], args) : native(key, ...args);
    return { lang: choice, t };
  } catch {
    catalogs.delete(choice);
    return { lang: browser, t: native };
  }
}

/** Translations are text, never markup. Icons and keyboard shortcuts stay
 *  alongside the translated span in the page. */
export function translatePage({ lang, t }: I18n) {
  document.documentElement.lang = lang;
  for (const attr of ["", "title", "aria-label", "alt"]) {
    const marker = attr ? `data-i18n-${attr}` : "data-i18n";
    for (const el of document.querySelectorAll(`[${marker}]`)) {
      const text = t(el.getAttribute(marker) as MessageKey);
      if (attr) el.setAttribute(attr, text);
      else el.textContent = text;
    }
  }
}
