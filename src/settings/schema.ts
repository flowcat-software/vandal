// The settings schema: what the settings window shows, declared as data.
//
// To add a setting, add an item to a group in `sections.tsx`. To add a new
// kind of control, add an item type to `Item` below and a component to the
// registry in `controls/index.ts` (TypeScript will insist on both).
import type { ComponentType, ReactNode } from "react";
import type { ShortcutId } from "../markup/shortcuts";
import type { KeyEntry } from "./fixedShortcuts";
import type { ToolId } from "../markup/toolStore";
import type { Settings } from "../shared/ipc";
import type { PathOf } from "./path";

interface BaseItem {
  /** Stable id: used as the React key and the control's DOM id. */
  id: string;
  label: string;
  description?: string;
  /** Extra words that should find this setting in search. */
  keywords?: string[];
  /** Hide the row entirely when false. */
  visible?: (s: Settings) => boolean;
  /** Grey the row out when true (keep it visible so it's discoverable). */
  disabled?: (s: Settings) => boolean;
}

export interface ToggleItem extends BaseItem {
  kind: "toggle";
  path: PathOf<Settings, boolean>;
}

export interface TextItem extends BaseItem {
  kind: "text";
  path: PathOf<Settings, string>;
  placeholder?: string;
  /** Live preview under the input, e.g. an example file name. */
  preview?: (value: string) => Promise<string>;
  /** Small help text under the input (e.g. available tokens). */
  help?: string;
}

export interface FolderItem extends BaseItem {
  kind: "folder";
  path: PathOf<Settings, string>;
}

export interface SliderItem extends BaseItem {
  kind: "slider";
  path: PathOf<Settings, number>;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
}

/** One of a fixed set of strings: joined buttons (default) or a dropdown. */
export interface ChoiceItem extends BaseItem {
  kind: "choice";
  path: PathOf<Settings, string>;
  options: readonly { value: string; label: string }[];
  control?: "segmented" | "select";
}

/** A number picker spec (PLAN 2C): its control type and values. */
export interface NumberPickerItem extends BaseItem {
  kind: "numberPicker";
  /** Picker specs are objects, so these aren't typed leaf paths. */
  path:
    | "styles.width"
    | "styles.fontSize"
    | "styles.pixelate"
    | "styles.blur"
    | "styles.spotlight"
    | "styles.stepSize"
    | "styles.cornerRadius";
  unit: "px" | "pt" | "%";
  /** 0 is always a choice, first in the list or the slider's start (PLAN 3D.18). */
  zero?: boolean;
  /** No "Buttons" control (it read as more buttons beside Spotlight's). */
  noButtons?: boolean;
  /** Preview the values as lines of that thickness. */
  lines?: boolean;
  /** A note under the editor while any value is below `value` (allowed, but weak). */
  warnBelow?: { value: number; message: string };
}

/** A color palette (PLAN 2C.2): up to 10 colors in the user's order. */
export interface PaletteItem extends BaseItem {
  kind: "palette";
  path: PathOf<Settings, string[]>;
}

/** One tool's own colors and widths, instead of the shared ones (PLAN 2C.2). */
export interface ToolStyleItem extends BaseItem {
  kind: "toolStyle";
  tool: ToolId;
  /** The tool draws lines, so a width override applies. */
  widths: boolean;
  /** Its strokes can be dashed, so it can have its own dash styles (PLAN 3X). */
  dashes?: boolean;
}

/**
 * A tool's fonts (PLAN 2C.3): the text tool's, or the step markers', which
 * can also follow the text tool's (PLAN 3D.13).
 */
export interface FontPickerItem extends BaseItem {
  kind: "fontPicker";
  path: "styles.font" | "styles.stepFont";
}

/** The arrow's head styles (PLAN 3W): a list of label, filled/open, width and length. */
export interface ArrowHeadsItem extends BaseItem {
  kind: "arrowHeads";
  path: "styles.arrowHeads";
}

/** The dash styles (PLAN 3X): a list of label, dash and gap, in line widths. */
export interface DashStylesItem extends BaseItem {
  kind: "dashStyles";
  path: "styles.dashes";
}

/** The accent color: the Windows accent, a preset or a custom color (PLAN 3A.2). */
export interface AccentItem extends BaseItem {
  kind: "accent";
  path: PathOf<Settings, string>;
}

/** A global shortcut, recorded by pressing it (PLAN 3B). */
export interface HotkeyItem extends BaseItem {
  kind: "hotkey";
  path: PathOf<Settings, string | null>;
}

/** A markup shortcut (PLAN 3F): a letter, alone or with Ctrl, Alt and Shift. */
export interface ShortcutItem extends BaseItem {
  kind: "shortcut";
  shortcut: ShortcutId;
}

/** A read-only table of shortcuts (PLAN 3F.4). */
export interface KeyListItem extends BaseItem {
  kind: "keyList";
  entries: KeyEntry[];
}

/** The About card: logo, name, version, description, author, link. */
export interface AboutItem extends BaseItem {
  kind: "about";
}

/** The browser extension: what it does and a link to its store page (PLAN 3N.10). */
export interface ExtensionItem extends BaseItem {
  kind: "extension";
}

/** Update status, Check now and Install (PLAN 3P.4). */
export interface UpdatesItem extends BaseItem {
  kind: "updates";
}

/** Read-only value, for things not editable yet or informational. */
export interface InfoItem extends BaseItem {
  kind: "info";
  value: (s: Settings) => string;
}

/** Settings › About › Debugging: the logs folder's size, Open and Clear (PLAN 3V.8). */
export interface LogsItem extends BaseItem {
  kind: "logs";
}

/** Settings › About › Reset: every setting, or the styles, as installed (asked first). */
export interface ResetItem extends BaseItem {
  kind: "reset";
}

export type Item =
  | ToggleItem
  | TextItem
  | FolderItem
  | SliderItem
  | ChoiceItem
  | NumberPickerItem
  | PaletteItem
  | ToolStyleItem
  | FontPickerItem
  | ArrowHeadsItem
  | DashStylesItem
  | AccentItem
  | HotkeyItem
  | ShortcutItem
  | KeyListItem
  | AboutItem
  | ExtensionItem
  | UpdatesItem
  | InfoItem
  | LogsItem
  | ResetItem;
export type ItemKind = Item["kind"];

export interface Group {
  /** Stable within a section, independent of the displayed title. */
  id: string;
  title?: string;
  /** The toolbar tool it's about: its icon goes before the title. */
  tool?: ToolId;
  /** Or the options bar's icon for what it sets (`pickerIcons.tsx`). */
  icon?: ReactNode;
  description?: string;
  items: Item[];
}

export interface Section {
  id: string;
  title: string;
  icon: ComponentType;
  description?: string;
  groups: Group[];
}

/** A group's element id, for the sidebar's links. */
export function groupId(section: Section, group: Group): string {
  return `group-${section.id}-${group.id}`;
}

/** Merge translated search terms by stable item id, including the English names in guides. */
export function searchIndex(sections: Section[]): ReadonlyMap<string, string> {
  const index = new Map<string, string>();
  for (const section of sections) {
    for (const group of section.groups) {
      for (const item of group.items) {
        const terms = [
          index.get(item.id),
          section.title,
          group.title,
          group.description,
          item.label,
          item.description,
          item.kind === "text" && item.help,
          ...(item.keywords ?? []),
          ...(item.kind === "choice" ? item.options.map((o) => o.label) : []),
        ];
        index.set(item.id, terms.filter(Boolean).join(" ").toLowerCase());
      }
    }
  }
  return index;
}

/** Show visible settings matching every query word, in their original order. */
export function searchSections(
  sections: Section[],
  index: ReadonlyMap<string, string>,
  query: string,
  settings: Settings,
) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return sections
    .map((section) => ({
      section,
      items: section.groups
        .flatMap((g) => g.items)
        .filter((item) => {
          if (item.visible && !item.visible(settings)) return false;
          const terms = index.get(item.id) ?? "";
          return words.every((word) => terms.includes(word));
        }),
    }))
    .filter((r) => r.items.length > 0);
}
