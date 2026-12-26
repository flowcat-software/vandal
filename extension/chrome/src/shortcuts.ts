// The extension's keyboard shortcuts (PLAN 3N.6), as the browser has them now:
// users change them at chrome://extensions/shortcuts, and a default that
// clashed with another extension is left unset.

import type { MessageKey } from "./i18n";

/** Command names (manifest "commands") and what to call them. */
export const COMMAND_LABELS: Record<string, MessageKey> = {
  _execute_action: "commandPopup",
  "capture-visible": "commandVisible",
  "capture-region": "commandRegion",
  "capture-full": "commandFull",
};

/** Each command's current shortcut ("" when unset). */
export async function getShortcuts(): Promise<Record<string, string>> {
  const commands = await chrome.commands.getAll();
  return Object.fromEntries(commands.map((c) => [c.name ?? "", c.shortcut ?? ""]));
}

/** The browser's page for changing them (Edge maps chrome:// to edge://). */
export function openShortcutSettings() {
  void chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
}
