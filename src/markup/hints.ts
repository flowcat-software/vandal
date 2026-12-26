// The hint line in the status bar (PLAN 2A.6e): one line saying which keys
// and modifiers do something right now. Most specific first: the control under
// the pointer, then the modifiers of a drag in progress, then the active tool
// (or typing), then, with Select and nothing selected, the general shortcuts.
//
// The tables in shared/locales/hints.* use the following syntax.
// Keys in brackets ("[Ctrl+1…9]") become key caps. " · " separates parts.
// Put the most useful part first, since a narrow window cuts the end off.
// The customizable shortcuts (PLAN 3F) go in braces, filled in by
// `withShortcuts`: "{pen}" is Pen's key
// (or nothing, if it has none), "{swapColors?}" drops its part when there's
// no key, and "{tools}" lists every tool's.

import { create } from "zustand";
import type { Language } from "../shared/i18n";
import en from "../shared/locales/hints.en";
import zhCN from "../shared/locales/hints.zh-CN";
import type { ShortcutId, ShortcutKeys } from "./shortcuts";
import { TOOLS, type ToolId } from "./toolStore";

const messages: Record<Language, typeof en> = { en, "zh-CN": zhCN };

/** Hints for controls, by the id in their `data-hint` attribute. */
export type ControlHint = keyof typeof en.control;

/** What a drag in progress is doing, for its modifier hints. */
export type DragHint = keyof typeof en.drag;

/** The color keys, naming both colors only when there are two. */
function colorKeys(m: typeof en, tool: ToolId, twoColors: boolean): string {
  if (tool === "step") return m.stepColors;
  if (tool === "callout") return m.calloutColors;
  if (tool === "text") return twoColors ? m.textColors : m.textColor;
  return twoColors ? m.shapeColors : m.color;
}

function toolHint(m: typeof en, tool: Exclude<ToolId, "select">, twoColors: boolean): string {
  if (tool === "redact" || tool === "spotlight") return m[tool];
  const action =
    tool === "pen" || tool === "highlighter" ? "stroke" : tool === "arrow" ? "line" : tool;
  return `${m[action]} · ${colorKeys(m, tool, twoColors)}`;
}

export interface HintState {
  hover: ControlHint | null;
  drag: DragHint | null;
  /** A host mode instead of a tool (the editor's crop, or no image yet). */
  mode: HostMode | null;
  tool: ToolId;
  selected: number;
  /** The one selected object is text. */
  textSelected: boolean;
  /** The one selected object is a line or an arrow (it can bend). */
  segmentSelected: boolean;
  /** The one selected object is a step marker. */
  stepSelected: boolean;
  /** The one selected object is a callout. */
  calloutSelected: boolean;
  /** A step marker's label is being typed. */
  labelTyping: boolean;
  typing: boolean;
  /** The pointer is over an object on the canvas. */
  overObject: boolean;
  /** What's being styled has a second color: border and fill, or text on a box. */
  twoColors: boolean;
  /** `editor.drawingToolsSelect`. */
  drawingToolsSelect: boolean;
  /** Redact selects text (its Detect text toggle is on and words were found). */
  redactText: boolean;
  /** The pointer is over a word that's already redacted. */
  overRedactedWord: boolean;
}

/** The hint to show, in the table's bracket format. */
export function chooseHint(s: HintState, language: Language = "en"): string {
  const m = messages[language] ?? en;
  if (s.hover) return m.control[s.hover];
  if (s.drag) return m.drag[s.drag];
  if (s.mode === "crop") return m.crop;
  if (s.mode === "resize") return m.resize;
  if (s.mode === "empty") return m.empty;
  if (s.typing)
    return `${m.typing} · ${colorKeys(m, s.tool === "callout" || s.calloutSelected ? "callout" : "text", s.twoColors)}`;
  if (s.labelTyping) return m.labelTyping;
  // With Select or the step tool (which selects what it places).
  if (s.selected === 1 && s.stepSelected && (s.tool === "select" || s.tool === "step"))
    return `${m.stepSelected} · ${m.selected}`;
  // With Select or the callout tool (which selects what it makes).
  if (s.selected === 1 && s.calloutSelected && (s.tool === "select" || s.tool === "callout"))
    return `${m.calloutSelected} · ${m.selected}`;
  if (s.tool === "select") {
    if (s.selected === 1 && s.textSelected) return `${m.textSelected} · ${m.selected}`;
    if (s.selected === 1 && s.segmentSelected) return `${m.segmentSelected} · ${m.selected}`;
    if (s.selected) return m.selected;
    return m.idle;
  }
  if (s.tool === "redact" && s.redactText && s.overRedactedWord) return m.unredact;
  const tool =
    s.tool === "redact" && s.redactText ? m.redactText : toolHint(m, s.tool, s.twoColors);
  if (s.tool === "pen" || s.tool === "highlighter") return tool;
  // Over an object, say what a press does and how to get the other behavior.
  if (s.overObject) {
    return `${s.drawingToolsSelect ? m.selectObject : m.drawOverObject} · ${tool}`;
  }
  return tool;
}

/** Fill in the customizable shortcuts' keys (see the top of this file). */
export function withShortcuts(hint: string, keys: ShortcutKeys): string {
  return hint
    .split(" · ")
    .flatMap((part) => {
      let dropped = false;
      const filled = part.replace(/\{(\w+)(\?)?\} ?/g, (_, id: string, optional?: string) => {
        if (id === "tools") {
          const all = TOOLS.map((t) => keys[t]).filter(Boolean);
          return all.map((k) => `[${k}] `).join("");
        }
        const key = keys[id as ShortcutId];
        if (key) return `[${key}] `;
        if (optional) dropped = true;
        return "";
      });
      return dropped || !filled.trim() ? [] : [filled.trimEnd()];
    })
    .join(" · ");
}

/** A hint split into text and key caps (each cap one key, e.g. ["Ctrl", "1…9"]). */
export type HintPart = { text: string } | { keys: string[] };

export function parseHint(hint: string): HintPart[] {
  const parts: HintPart[] = [];
  let text = "";
  let i = 0;
  while (i < hint.length) {
    if (hint[i] !== "[") {
      text += hint[i++];
      continue;
    }
    // A "]" closes the caps unless it is itself a key: "[Ctrl+]]".
    let end = i + 1;
    while (end < hint.length && !(hint[end] === "]" && end > i + 1 && hint[end - 1] !== "+")) end++;
    if (end >= hint.length) {
      text += hint.slice(i);
      break;
    }
    if (text) parts.push({ text });
    text = "";
    parts.push({ keys: hint.slice(i + 1, end).split(/\+(?=.)/) });
    i = end + 1;
  }
  if (text) parts.push({ text });
  return parts;
}

/** Modes a host adds beside the tools. */
export type HostMode = "crop" | "resize" | "empty";

interface HintSources {
  hover: ControlHint | null;
  drag: DragHint | null;
  mode: HostMode | null;
  overObject: boolean;
  overRedactedWord: boolean;
}

/** What the canvas and the pointer report; the rest comes from the stores. */
export const useHintSources = create<HintSources>(() => ({
  hover: null,
  drag: null,
  mode: null,
  overObject: false,
  overRedactedWord: false,
}));

export function setDragHint(drag: DragHint | null): void {
  if (useHintSources.getState().drag !== drag) useHintSources.setState({ drag });
}

export function setOverRedactedWord(overRedactedWord: boolean): void {
  if (useHintSources.getState().overRedactedWord !== overRedactedWord)
    useHintSources.setState({ overRedactedWord });
}

export function setOverObject(overObject: boolean): void {
  if (useHintSources.getState().overObject !== overObject) useHintSources.setState({ overObject });
}
