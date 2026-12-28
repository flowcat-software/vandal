// The extension's settings (PLAN 3N), in chrome.storage.sync so they follow
// the user's browser profile. Separate from Vandal's own settings on purpose.

import { DEFAULT_TEMPLATE } from "./filename";
import { type Language, type MessageKey, languageChoice } from "./i18n";

/** What happens after a capture. The result tab always offers all of them. */
export type AfterCapture = "result" | "copy" | "save" | "vandal";

/** "vandal" is offered only when Vandal answers (vandal.ts). */
export const AFTER_CAPTURE: { value: AfterCapture; label: MessageKey }[] = [
  { value: "result", label: "showResult" },
  { value: "copy", label: "copyToClipboard" },
  { value: "save", label: "save" },
  { value: "vandal", label: "openInVandal" },
];

/** Which Vandal captures go to, when both are registered (vandal.ts). */
export type VandalHost = "installed" | "dev";

export interface Settings {
  language: Language;
  afterCapture: AfterCapture;
  /** Show a Save as dialog for Save too. Otherwise the browser's download
   *  settings decide: its download folder, or asking for each file. */
  saveAs: boolean;
  template: string;
  /** Full page: show sticky and fixed elements once, not on every screen. */
  hideFixed: boolean;
  /** Close the result tab once Open in Vandal worked. */
  closeAfterVandal: boolean;
  vandalHost: VandalHost;
}

export const DEFAULTS: Settings = {
  language: "system",
  afterCapture: "result",
  saveAs: false,
  template: DEFAULT_TEMPLATE,
  hideFixed: true,
  closeAfterVandal: false,
  vandalHost: "installed",
};

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get({ ...DEFAULTS });
  const settings = { ...DEFAULTS, ...stored } as Settings;
  settings.language = languageChoice(settings.language);
  return settings;
}

export async function setSettings(changes: Partial<Settings>): Promise<void> {
  await chrome.storage.sync.set(changes);
}

/** The auto number `{n}` gets next. Kept per device: it counts this PC's saves. */
export async function nextNumber(): Promise<number> {
  const { nextNumber } = await chrome.storage.local.get({ nextNumber: 1 });
  return nextNumber as number;
}

export async function countNumber(used: number): Promise<void> {
  await chrome.storage.local.set({ nextNumber: used + 1 });
}
