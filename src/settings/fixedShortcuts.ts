// The shortcuts that can't be changed (PLAN 3F.4), for Settings › Keyboard
// shortcuts: a cheat sheet. Kept in step with `useMarkupKeys.ts`,
// `OverlayApp.tsx`, `EditorApp.tsx`, `useCropKeys.ts` and `Stage.tsx`; the
// ones with letters are also in `FIXED` (shortcuts.rs), which the tools'
// shortcuts may not take.

import type { Translate } from "./i18n";

/** One line: its key combinations (alternatives), and what they do. */
export interface KeyEntry {
  /** "Ctrl+Shift+Z"; lowercase words are mouse actions ("Space+drag"). */
  keys: string[];
  what: string;
}

/** Translate mouse actions, both as separate labels and in search terms like "Ctrl+wheel". */
export function keyLabel(key: string, t: Translate): string {
  return key.replace(/\b(?:drag|wheel)$/, (action) =>
    action === "drag" ? t("settings.keys.drag") : t("settings.keys.wheel"),
  );
}

export const markupKeys = (t: Translate): KeyEntry[] => [
  { keys: ["1…0"], what: t("settings.keys.lineWidth") },
  { keys: ["Shift+1…0"], what: t("settings.keys.pointerWidth") },
  { keys: ["Alt+1…0"], what: t("settings.keys.fontOrRadius") },
  { keys: ["`", "Shift+`", "Alt+`"], what: t("settings.keys.first") },
  { keys: ["Alt+↑", "Alt+↓"], what: t("settings.keys.previousFont") },
  { keys: ["Ctrl+1…9"], what: t("settings.keys.color") },
  { keys: ["Ctrl+Shift+1…9"], what: t("settings.keys.secondColor") },
  { keys: ["Ctrl+Z"], what: t("settings.keys.undo") },
  { keys: ["Ctrl+Y", "Ctrl+Shift+Z"], what: t("settings.keys.redo") },
  { keys: ["Ctrl+A"], what: t("settings.keys.selectAll") },
  { keys: ["Ctrl+D"], what: t("settings.keys.duplicate") },
  { keys: ["Ctrl+Alt+C"], what: t("settings.keys.copyStyle") },
  { keys: ["Ctrl+Alt+V"], what: t("settings.keys.pasteStyle") },
  { keys: ["Del", "Backspace"], what: t("common.delete") },
  { keys: ["←↑↓→"], what: t("settings.keys.nudge") },
  { keys: ["Ctrl+]", "Ctrl+["], what: t("settings.keys.layers") },
  { keys: ["Ctrl+Shift+]", "Ctrl+Shift+["], what: t("settings.keys.frontBack") },
  { keys: ["Enter"], what: t("settings.keys.edit") },
  { keys: ["Esc"], what: t("settings.keys.deselect") },
  { keys: ["Ctrl+B", "Ctrl+I"], what: t("settings.keys.fontStyle") },
  { keys: ["Shift+drag"], what: t("settings.keys.constrain") },
  { keys: ["Ctrl+drag"], what: t("settings.keys.drawOver") },
  { keys: ["Ctrl+C"], what: t("common.copy") },
  { keys: ["Ctrl+S"], what: t("common.save") },
  { keys: ["Ctrl+,"], what: t("common.settings") },
];

export const quickEditKeys = (t: Translate): KeyEntry[] => [
  { keys: ["F"], what: t("settings.keys.thisScreen") },
  { keys: ["A"], what: t("settings.keys.allScreens") },
  { keys: ["←↑↓→"], what: t("settings.keys.moveArea") },
  { keys: ["Ctrl+←↑↓→"], what: t("settings.keys.resizeArea") },
  {
    keys: ["Shift+drag"],
    what: t("settings.keys.constrainArea"),
  },
  { keys: ["Enter"], what: t("common.done") },
  { keys: ["Ctrl+E"], what: t("settings.keys.openEditor") },
  { keys: ["Esc"], what: t("settings.keys.exit") },
];

export const editorKeys = (t: Translate): KeyEntry[] => [
  { keys: ["Ctrl+Shift+S"], what: t("settings.keys.saveAs") },
  { keys: ["Ctrl+Alt+I"], what: t("settings.keys.resize") },
  { keys: ["Ctrl+N"], what: t("settings.keys.capture") },
  { keys: ["Ctrl+O"], what: t("settings.keys.openImage") },
  { keys: ["Ctrl+Shift+C"], what: t("settings.keys.copyMarks") },
  { keys: ["Ctrl+V"], what: t("settings.keys.pasteMarks") },
  { keys: ["Ctrl+Alt+Shift+C"], what: t("settings.keys.copyMarkup") },
  { keys: ["Ctrl+Alt+Shift+V"], what: t("settings.keys.pasteMarkup") },
  {
    keys: ["←", "→"],
    what: t("settings.keys.nextImage"),
  },
  { keys: ["Home", "End"], what: t("settings.keys.firstImage") },
  { keys: ["Ctrl+W"], what: t("common.close") },
  { keys: ["Ctrl+=", "Ctrl+-"], what: t("settings.keys.zoomStep") },
  { keys: ["Ctrl+wheel"], what: t("settings.keys.zoom") },
  { keys: ["Ctrl+0"], what: t("settings.keys.fit") },
  { keys: ["Ctrl+Shift+0"], what: t("settings.keys.actual") },
  { keys: ["Space+drag", "wheel"], what: t("settings.keys.pan") },
  { keys: ["Enter", "Esc"], what: t("settings.keys.applyCrop") },
  { keys: ["Ctrl+drag"], what: t("settings.keys.cropBox") },
];
