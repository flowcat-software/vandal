// Every setting in the settings window, declared as data. See schema.ts.
//
// Pages follow the capture flow (PLAN §4.7): General (the app itself),
// Capture (taking the shot), Copy & save (where the image goes), Markup (tools
// and styles, shared by quick edit and the editor), Keyboard shortcuts, About.
import { CORNER_ICON, LINE_STYLE_ICON, LINE_WIDTH_ICON } from "../markup/pickerIcons";
import { DEFAULT_SHORTCUTS, shortcutName, type ShortcutId } from "../markup/shortcuts";
import { commands } from "../shared/ipc";
import { translator, type Translate } from "./i18n";
import { editorKeys, keyLabel, markupKeys, quickEditKeys } from "./fixedShortcuts";
import {
  PALETTE_ICON,
  AboutIcon,
  CaptureIcon,
  GeneralIcon,
  KeyboardIcon,
  MarkupIcon,
  SaveIcon,
  UpdatesIcon,
} from "./icons";
import { searchIndex, type Section } from "./schema";

/** Autonyms stay recognizable even if the current language isn't. */
const LANGUAGES = [
  { value: "en", label: "settings.language.en" },
  { value: "zh-CN", label: "settings.language.zhCN" },
] as const;

/** Only used while searching. A language switch keeps the same results and focus. */
export function createSearchIndex() {
  return searchIndex(LANGUAGES.flatMap(({ value }) => createSections(translator(value))));
}

/** What clicking the tray icon or opening Vandal does (PLAN 3G). */
const iconActions = (t: Translate) =>
  [
    { value: "capture", label: t("settings.hotkeyRegion.label") },
    { value: "editor", label: t("settings.tray.openEditor") },
  ] as const;

/** The color picker's copy formats (PLAN 3Y), as the color #1e88e5 would copy. */
const COLOR_FORMATS = [
  { value: "hexLower", label: "#1e88e5" },
  { value: "hexUpper", label: "#1E88E5" },
  { value: "rgb", label: "rgb(30, 136, 229)" },
  { value: "rgbBare", label: "30, 136, 229" },
  { value: "hsl", label: "hsl(208, 79%, 51%)" },
] as const;

export const createSections = (t: Translate): Section[] => [
  {
    id: "general",
    title: t("settings.page.general.title"),
    icon: GeneralIcon,
    description: t("settings.page.general.description"),
    groups: [
      {
        id: "appearance",
        title: t("settings.group.appearance.title"),
        items: [
          {
            id: "language",
            kind: "choice",
            path: "appearance.language",
            label: t("settings.language.label"),
            options: [
              { value: "system", label: t("settings.language.system") },
              ...LANGUAGES.map(({ value, label }) => ({ value, label: t(label) })),
            ],
            keywords: [t("settings.language.keywords")],
          },
          {
            id: "theme",
            kind: "choice",
            path: "appearance.theme",
            label: t("settings.theme.label"),
            options: [
              { value: "system", label: t("settings.theme.option.system") },
              { value: "light", label: t("settings.theme.option.light") },
              { value: "dark", label: t("settings.theme.option.dark") },
            ],
            keywords: [t("settings.theme.keywords")],
          },
          {
            id: "accent",
            kind: "accent",
            path: "appearance.accent",
            label: t("settings.accent.label"),
            description: t("settings.accent.description"),
            keywords: [t("settings.accent.keywords")],
          },
        ],
      },
      {
        id: "startup",
        title: t("settings.group.startup.title"),
        items: [
          {
            id: "launch-on-login",
            kind: "toggle",
            path: "startup.launchOnLogin",
            label: t("settings.launchOnLogin.label"),
            description: t("settings.launchOnLogin.description"),
            keywords: [t("settings.launchOnLogin.keywords")],
          },
        ],
      },
      {
        id: "tray-icon-and-app-icon",
        title: t("settings.group.trayIconAndAppIcon.title"),
        items: [
          {
            id: "tray-click-action",
            kind: "choice",
            path: "tray.clickAction",
            label: t("settings.trayClickAction.label"),
            options: iconActions(t),
            keywords: [t("settings.trayClickAction.keywords")],
          },
          {
            id: "launch-action",
            kind: "choice",
            path: "startup.launchAction",
            label: t("settings.launchAction.label"),
            description: t("settings.launchAction.description"),
            options: iconActions(t),
            keywords: [t("settings.launchAction.keywords")],
          },
        ],
      },
      {
        id: "notifications",
        title: t("settings.group.notifications.title"),
        items: [
          {
            id: "notify-copied",
            kind: "toggle",
            path: "afterCapture.notifyCopied",
            label: t("settings.notifyCopied.label"),
            keywords: [t("settings.notifyCopied.keywords")],
          },
          {
            id: "notify-saved",
            kind: "toggle",
            path: "afterCapture.notifySaved",
            label: t("settings.notifySaved.label"),
            description: t("settings.notifySaved.description"),
            keywords: [t("settings.notifySaved.keywords")],
          },
          {
            id: "notification-save-button",
            kind: "toggle",
            path: "save.notificationSaveButton",
            label: t("settings.notificationSaveButton.label"),
            description: t("settings.notificationSaveButton.description"),
            keywords: [t("settings.notificationSaveButton.keywords")],
          },
          {
            id: "notification-edit-button",
            kind: "toggle",
            path: "editor.notificationEditButton",
            label: t("settings.notificationEditButton.label"),
            description: t("settings.notificationEditButton.description"),
            keywords: [t("settings.notificationEditButton.keywords")],
          },
        ],
      },
    ],
  },
  {
    id: "capture",
    title: t("settings.page.capture.title"),
    icon: CaptureIcon,
    description: t("settings.page.capture.description"),
    groups: [
      {
        id: "selection-screen",
        title: t("settings.group.selectionScreen.title"),
        items: [
          {
            id: "dim-opacity",
            kind: "slider",
            path: "overlay.dimOpacity",
            label: t("settings.dimOpacity.label"),
            description: t("settings.dimOpacity.description"),
            min: 0,
            max: 0.9,
            step: 0.05,
            format: (v) => `${Math.round(v * 100)}%`,
            keywords: [t("settings.dimOpacity.keywords")],
          },
          {
            id: "show-dimensions",
            kind: "toggle",
            path: "overlay.showDimensions",
            label: t("settings.showDimensions.label"),
            description: t("settings.showDimensions.description"),
            keywords: [t("settings.showDimensions.keywords")],
          },
        ],
      },
      {
        id: "quick-edit",
        title: t("settings.group.quickEdit.title"),
        items: [
          {
            id: "quick-edit",
            kind: "toggle",
            path: "quickEdit.enabled",
            label: t("settings.quickEdit.label"),
            description: t("settings.quickEdit.description"),
            keywords: [t("settings.quickEdit.keywords")],
          },
          {
            id: "quick-edit-close-copy",
            kind: "toggle",
            path: "quickEdit.closeOnCopy",
            label: t("settings.quickEditCloseCopy.label"),
            description: t("settings.quickEditCloseCopy.description"),
            keywords: [t("settings.quickEditCloseCopy.keywords")],
            disabled: (s) => !s.quickEdit.enabled,
          },
          {
            id: "quick-edit-close-save",
            kind: "toggle",
            path: "quickEdit.closeOnSave",
            label: t("settings.quickEditCloseSave.label"),
            description: t("settings.quickEditCloseSave.description"),
            keywords: [t("settings.quickEditCloseSave.keywords")],
            disabled: (s) => !s.quickEdit.enabled,
          },
        ],
      },
      {
        // PLAN 3Y.2
        id: "color-picker",
        title: t("settings.group.colorPicker.title"),
        description: t("settings.group.colorPicker.description"),
        items: [
          {
            id: "color-picker-hotkey",
            kind: "hotkey",
            path: "hotkeys.colorPicker",
            label: t("settings.colorPickerHotkey.label"),
            keywords: [t("settings.colorPickerHotkey.keywords")],
          },
          {
            id: "color-picker-format",
            kind: "choice",
            control: "select",
            path: "colorPicker.copyFormat",
            label: t("settings.colorPickerFormat.label"),
            options: COLOR_FORMATS,
            keywords: [t("settings.colorPickerFormat.keywords")],
          },
          {
            id: "color-picker-notify",
            kind: "toggle",
            path: "colorPicker.notify",
            label: t("settings.colorPickerNotify.label"),
            description: t("settings.colorPickerNotify.description"),
            keywords: [t("settings.colorPickerNotify.keywords")],
          },
          {
            id: "color-picker-also-copy",
            kind: "toggle",
            path: "colorPicker.alsoCopy",
            label: t("settings.colorPickerAlsoCopy.label"),
            description: t("settings.colorPickerAlsoCopy.description"),
            keywords: [t("settings.colorPickerAlsoCopy.keywords")],
          },
        ],
      },
    ],
  },
  {
    id: "copy-save",
    title: t("settings.page.copySave.title"),
    icon: SaveIcon,
    description: t("settings.page.copySave.description"),
    groups: [
      {
        id: "after-a-capture",
        title: t("settings.group.afterACapture.title"),
        items: [
          {
            id: "copy-to-clipboard",
            kind: "toggle",
            path: "afterCapture.copyToClipboard",
            label: t("settings.copyToClipboard.label"),
            keywords: [t("settings.copyToClipboard.keywords")],
          },
          {
            id: "auto-save",
            kind: "toggle",
            path: "afterCapture.autoSave",
            label: t("settings.autoSave.label"),
            description: t("settings.autoSave.description"),
            keywords: [t("settings.autoSave.keywords")],
          },
          {
            id: "open-editor",
            kind: "toggle",
            path: "afterCapture.openEditor",
            label: t("settings.openEditor.label"),
            description: t("settings.openEditor.description"),
            keywords: [t("settings.openEditor.keywords")],
          },
        ],
      },
      {
        id: "closing-the-editor",
        title: t("settings.group.closingTheEditor.title"),
        description: t("settings.group.closingTheEditor.description"),
        items: [
          {
            id: "editor-close-copy",
            kind: "toggle",
            path: "editor.onClose.copy",
            label: t("settings.editorCloseCopy.label"),
            keywords: [t("settings.editorCloseCopy.keywords")],
          },
          {
            id: "editor-close-save",
            kind: "toggle",
            path: "editor.onClose.save",
            label: t("settings.editorCloseSave.label"),
            description: t("settings.editorCloseSave.description"),
            keywords: [t("settings.editorCloseSave.keywords")],
          },
        ],
      },
      {
        id: "where-to-save",
        title: t("settings.group.whereToSave.title"),
        items: [
          {
            id: "save-directory",
            kind: "folder",
            path: "save.directory",
            label: t("settings.saveDirectory.label"),
            keywords: [t("settings.saveDirectory.keywords")],
          },
          {
            id: "filename-template",
            kind: "text",
            path: "save.filenameTemplate",
            label: t("settings.filenameTemplate.label"),
            preview: (template) => commands.previewFilename(template),
            help: t("settings.filenameTemplate.help"),
            keywords: [t("settings.filenameTemplate.keywords")],
          },
        ],
      },
      {
        id: "open-and-save-as",
        title: t("settings.group.openAndSaveAs.title"),
        description: t("settings.group.openAndSaveAs.description"),
        items: [
          {
            id: "open-starts-in",
            kind: "choice",
            control: "select",
            path: "save.openStartsIn",
            label: t("settings.openStartsIn.label"),
            options: [
              { value: "lastOpened", label: t("settings.openStartsIn.option.lastOpened") },
              { value: "saveFolder", label: t("settings.folder.save") },
            ],
            keywords: [t("settings.openStartsIn.keywords")],
          },
          {
            id: "save-as-starts-in",
            kind: "choice",
            control: "select",
            path: "save.saveAsStartsIn",
            label: t("settings.saveAsStartsIn.label"),
            description: t("settings.saveAsStartsIn.description"),
            options: [
              { value: "lastSaved", label: t("settings.saveAsStartsIn.option.lastSaved") },
              { value: "imageFolder", label: t("settings.saveAsStartsIn.option.imageFolder") },
              { value: "saveFolder", label: t("settings.folder.save") },
            ],
            keywords: [t("settings.saveAsStartsIn.keywords")],
          },
        ],
      },
      {
        id: "opened-images",
        title: t("settings.group.openedImages.title"),
        items: [
          {
            id: "editor-confirm-overwrite",
            kind: "toggle",
            path: "editor.confirmOverwrite",
            label: t("settings.editorConfirmOverwrite.label"),
            description: t("settings.editorConfirmOverwrite.description"),
            keywords: [t("settings.editorConfirmOverwrite.keywords")],
          },
        ],
      },
    ],
  },
  {
    id: "markup",
    title: t("settings.page.markup.title"),
    icon: MarkupIcon,
    description: t("settings.page.markup.description"),
    groups: [
      {
        id: "behavior",
        title: t("settings.group.behavior.title"),
        items: [
          {
            id: "editor-drawing-tools-select",
            kind: "toggle",
            path: "editor.drawingToolsSelect",
            label: t("settings.editorDrawingToolsSelect.label"),
            description: t("settings.editorDrawingToolsSelect.description"),
            keywords: [t("settings.editorDrawingToolsSelect.keywords")],
          },
          {
            id: "editor-share-color",
            kind: "toggle",
            path: "editor.shareColor",
            label: t("settings.editorShareColor.label"),
            description: t("settings.editorShareColor.description"),
            keywords: [t("settings.editorShareColor.keywords")],
          },
          {
            id: "editor-remember-tool-styles",
            kind: "toggle",
            path: "editor.rememberToolStyles",
            label: t("settings.editorRememberToolStyles.label"),
            description: t("settings.editorRememberToolStyles.description"),
            keywords: [t("settings.editorRememberToolStyles.keywords")],
          },
          {
            id: "editor-shortcut-hints",
            kind: "toggle",
            path: "editor.showShortcutHints",
            label: t("settings.editorShortcutHints.label"),
            description: t("settings.editorShortcutHints.description"),
            keywords: [t("settings.editorShortcutHints.keywords")],
          },
          {
            id: "editor-scroll-hints",
            kind: "toggle",
            path: "editor.scrollHints",
            label: t("settings.editorScrollHints.label"),
            description: t("settings.editorScrollHints.description"),
            keywords: [t("settings.editorScrollHints.keywords")],
          },
          {
            id: "editor-button-units",
            kind: "toggle",
            path: "editor.showButtonUnits",
            label: t("settings.editorButtonUnits.label"),
            description: t("settings.editorButtonUnits.description"),
            keywords: [t("settings.editorButtonUnits.keywords")],
          },
        ],
      },
      {
        id: "colors",
        title: t("settings.group.colors.title"),
        icon: PALETTE_ICON,
        items: [
          {
            id: "styles-palette",
            kind: "palette",
            path: "styles.palette",
            label: t("settings.stylesPalette.label"),
            description: t("settings.stylesPalette.description"),
            keywords: [t("settings.stylesPalette.keywords")],
          },
          {
            id: "styles-color-control",
            kind: "choice",
            path: "styles.colorControl",
            label: t("settings.picker.label"),
            description: t("settings.stylesColorControl.description"),
            options: [
              { value: "swatches", label: t("settings.picker.swatches") },
              { value: "dropdown", label: t("settings.picker.dropdown") },
            ],
            keywords: [t("settings.stylesColorControl.keywords")],
          },
        ],
      },
      {
        id: "line-width",
        title: t("settings.group.lineWidth.title"),
        icon: LINE_WIDTH_ICON,
        items: [
          {
            id: "styles-width",
            kind: "numberPicker",
            path: "styles.width",
            label: t("settings.stylesWidth.label"),
            description: t("settings.stylesWidth.description"),
            unit: "px",
            lines: true,
            keywords: [t("settings.stylesWidth.keywords")],
          },
        ],
      },
      {
        id: "line-style",
        title: t("settings.group.lineStyle.title"),
        icon: LINE_STYLE_ICON,
        description: t("settings.group.lineStyle.description"),
        items: [
          {
            id: "dash-styles",
            kind: "dashStyles",
            path: "styles.dashes",
            label: t("settings.dashStyles.label"),
            keywords: [t("settings.dashStyles.keywords")],
          },
        ],
      },
      {
        id: "rounded-corners",
        title: t("settings.group.roundedCorners.title"),
        icon: CORNER_ICON,
        items: [
          {
            id: "styles-corner-radius",
            kind: "numberPicker",
            path: "styles.cornerRadius",
            label: t("settings.stylesCornerRadius.label"),
            description: t("settings.stylesCornerRadius.description"),
            unit: "px",
            zero: true,
            noButtons: true,
            keywords: [t("settings.stylesCornerRadius.keywords")],
          },
        ],
      },
      {
        id: "text",
        title: t("settings.group.text.title"),
        tool: "text",
        items: [
          {
            id: "styles-fonts",
            kind: "fontPicker",
            path: "styles.font",
            label: t("settings.stylesFonts.label"),
            description: t("settings.stylesFonts.description"),
            keywords: [t("settings.stylesFonts.keywords")],
          },
          {
            id: "styles-font-size",
            kind: "numberPicker",
            path: "styles.fontSize",
            label: t("settings.stylesFontSize.label"),
            description: t("settings.stylesFontSize.description"),
            unit: "pt",
            keywords: [t("settings.stylesFontSize.keywords")],
          },
        ],
      },
      {
        id: "arrows",
        title: t("settings.group.arrows.title"),
        tool: "arrow",
        description: t("settings.group.arrows.description"),
        items: [
          {
            id: "arrow-heads",
            kind: "arrowHeads",
            path: "styles.arrowHeads",
            label: t("settings.arrowHeads.label"),
            keywords: [t("settings.arrowHeads.keywords")],
          },
          {
            id: "tool-style-arrow",
            kind: "toolStyle",
            tool: "arrow",
            label: shortcutName("arrow", t),
            widths: true,
            dashes: true,
            keywords: [t("settings.toolStyleArrow.keywords")],
          },
        ],
      },
      {
        id: "redact",
        title: t("settings.group.redact.title"),
        tool: "redact",
        items: [
          {
            id: "styles-pixelate",
            kind: "numberPicker",
            path: "styles.pixelate",
            label: t("settings.stylesPixelate.label"),
            description: t("settings.stylesPixelate.description"),
            unit: "px",
            keywords: [t("settings.stylesPixelate.keywords")],
            // PLAN 3I.2: allowed for a light effect, but weak on text.
            warnBelow: {
              value: 6,
              message: t("settings.stylesPixelate.message"),
            },
          },
          {
            id: "styles-blur",
            kind: "numberPicker",
            path: "styles.blur",
            label: t("settings.stylesBlur.label"),
            description: t("settings.stylesBlur.description"),
            unit: "px",
            keywords: [t("settings.stylesBlur.keywords")],
            warnBelow: {
              value: 3,
              message: t("settings.stylesBlur.message"),
            },
          },
        ],
      },
      {
        id: "spotlight",
        title: t("settings.group.spotlight.title"),
        tool: "spotlight",
        items: [
          {
            id: "styles-spotlight",
            kind: "numberPicker",
            path: "styles.spotlight",
            label: t("settings.stylesSpotlight.label"),
            description: t("settings.stylesSpotlight.description"),
            unit: "%",
            keywords: [t("settings.stylesSpotlight.keywords")],
          },
        ],
      },
      {
        id: "step-markers",
        title: t("settings.group.stepMarkers.title"),
        tool: "step",
        items: [
          {
            id: "styles-step-size",
            kind: "numberPicker",
            path: "styles.stepSize",
            label: t("settings.stylesStepSize.label"),
            description: t("settings.stylesStepSize.description"),
            unit: "px",
            keywords: [t("settings.stylesStepSize.keywords")],
          },
          {
            id: "styles-step-fonts",
            kind: "fontPicker",
            path: "styles.stepFont",
            label: t("settings.stylesStepFonts.label"),
            description: t("settings.stylesStepFonts.description"),
            keywords: [t("settings.stylesStepFonts.keywords")],
          },
        ],
      },
      {
        id: "per-tool-styles",
        title: t("settings.group.perToolStyles.title"),
        description: t("settings.group.perToolStyles.description"),
        items: [
          {
            id: "tool-style-pen",
            kind: "toolStyle",
            tool: "pen",
            label: shortcutName("pen", t),
            widths: true,
            keywords: [t("settings.toolStyle.keywords")],
          },
          {
            id: "tool-style-highlighter",
            kind: "toolStyle",
            tool: "highlighter",
            label: shortcutName("highlighter", t),
            widths: true,
            keywords: [t("settings.toolStyle.keywords")],
          },
          {
            id: "tool-style-line",
            kind: "toolStyle",
            tool: "line",
            label: shortcutName("line", t),
            widths: true,
            dashes: true,
            keywords: [t("settings.toolStyle.keywords")],
          },
          {
            id: "tool-style-rect",
            kind: "toolStyle",
            tool: "rect",
            label: shortcutName("rect", t),
            widths: true,
            dashes: true,
            keywords: [t("settings.toolStyle.keywords")],
          },
          {
            id: "tool-style-ellipse",
            kind: "toolStyle",
            tool: "ellipse",
            label: shortcutName("ellipse", t),
            widths: true,
            dashes: true,
            keywords: [t("settings.toolStyle.keywords")],
          },
          {
            id: "tool-style-text",
            kind: "toolStyle",
            tool: "text",
            label: shortcutName("text", t),
            widths: false,
            keywords: [t("settings.toolStyleText.keywords")],
          },
          {
            id: "tool-style-callout",
            kind: "toolStyle",
            tool: "callout",
            label: shortcutName("callout", t),
            widths: true,
            dashes: true,
            keywords: [t("settings.toolStyleCallout.keywords")],
          },
          {
            id: "tool-style-step",
            kind: "toolStyle",
            tool: "step",
            label: t("settings.toolStyleStep.label"),
            widths: false,
            keywords: [t("settings.toolStyleStep.keywords")],
          },
        ],
      },
    ],
  },
  {
    id: "shortcuts",
    title: t("settings.page.shortcuts.title"),
    icon: KeyboardIcon,
    description: t("settings.page.shortcuts.description"),
    groups: [
      {
        id: "capture",
        title: t("settings.group.capture.title"),
        description: t("settings.group.capture.description"),
        items: [
          {
            id: "hotkey-region",
            kind: "hotkey",
            path: "hotkeys.region",
            label: t("settings.hotkeyRegion.label"),
            keywords: [t("settings.hotkeyRegion.keywords")],
          },
          {
            id: "hotkey-window",
            kind: "hotkey",
            path: "hotkeys.window",
            label: t("settings.hotkeyWindow.label"),
            keywords: [t("settings.hotkeyWindow.keywords")],
          },
          {
            id: "hotkey-fullscreen",
            kind: "hotkey",
            path: "hotkeys.fullscreen",
            label: t("settings.hotkeyFullscreen.label"),
            description: t("settings.hotkeyFullscreen.description"),
            keywords: [t("settings.hotkeyFullscreen.keywords")],
          },
          {
            id: "hotkey-all-screens",
            kind: "hotkey",
            path: "hotkeys.allScreens",
            label: t("settings.hotkeyAllScreens.label"),
            description: t("settings.hotkeyAllScreens.description"),
            keywords: [t("settings.hotkeyAllScreens.keywords")],
          },
          {
            id: "hotkey-color-picker",
            kind: "hotkey",
            path: "hotkeys.colorPicker",
            label: t("settings.hotkeyColorPicker.label"),
            description: t("settings.hotkeyColorPicker.description"),
            keywords: [t("settings.hotkeyColorPicker.keywords")],
          },
        ],
      },
      {
        id: "tools",
        title: t("settings.group.tools.title"),
        description: t("settings.group.tools.description"),
        items: (Object.keys(DEFAULT_SHORTCUTS) as ShortcutId[]).map((shortcut) => ({
          id: `shortcut-${shortcut}`,
          kind: "shortcut" as const,
          shortcut,
          label: shortcutName(shortcut, t),
          description:
            shortcut === "crop" || shortcut === "resize"
              ? t("settings.shortcut.inEditor")
              : undefined,
          keywords: [t("settings.shortcut.toolKeywords")],
        })),
      },
      {
        id: "other-shortcuts",
        title: t("settings.group.otherShortcuts.title"),
        description: t("settings.group.otherShortcuts.description"),
        items: (
          [
            [
              "keys-markup",
              t("settings.shortcut.markingUp"),
              t("settings.shortcut.markingUpWhere"),
              markupKeys(t),
            ],
            ["keys-quick-edit", t("settings.group.quickEdit.title"), undefined, quickEditKeys(t)],
            ["keys-editor", t("settings.shortcut.editor"), undefined, editorKeys(t)],
          ] as const
        ).map(([id, label, description, entries]) => ({
          id,
          kind: "keyList" as const,
          label,
          description,
          entries,
          // Found by what they do: "duplicate", "zoom"...
          keywords: [
            t("settings.shortcut.keywords"),
            ...entries.flatMap((e) => [e.what, ...e.keys.map((key) => keyLabel(key, t))]),
          ],
        })),
      },
    ],
  },
  {
    id: "updates",
    title: t("settings.page.updates.title"),
    icon: UpdatesIcon,
    groups: [
      {
        id: "updates",
        items: [
          {
            id: "update-status",
            kind: "updates",
            label: t("settings.updateStatus.label"),
            keywords: [t("settings.updateStatus.keywords")],
          },
          {
            id: "check-automatically",
            kind: "toggle",
            path: "updates.checkAutomatically",
            label: t("settings.checkAutomatically.label"),
            description: t("settings.checkAutomatically.description"),
            keywords: [t("settings.checkAutomatically.keywords")],
          },
          {
            id: "update-channel",
            kind: "choice",
            path: "updates.channel",
            label: t("settings.updateChannel.label"),
            description: t("settings.updateChannel.description"),
            options: [
              { value: "stable", label: t("settings.updateChannel.option.stable") },
              { value: "beta", label: t("settings.updateChannel.option.beta") },
            ],
            keywords: [t("settings.updateChannel.keywords")],
          },
        ],
      },
    ],
  },
  {
    id: "about",
    title: t("settings.page.about.title"),
    icon: AboutIcon,
    groups: [
      {
        id: "about",
        items: [
          {
            id: "about",
            kind: "about",
            label: t("settings.about.label"),
            keywords: [t("settings.about.keywords")],
          },
        ],
      },
      {
        id: "chrome-extension",
        title: t("settings.group.chromeExtension.title"),
        items: [
          {
            id: "extension",
            kind: "extension",
            label: t("settings.extension.label"),
            keywords: [t("settings.extension.keywords")],
          },
        ],
      },
      {
        id: "debugging",
        title: t("settings.group.debugging.title"),
        items: [
          {
            id: "logging",
            kind: "toggle",
            path: "debugging.logging",
            label: t("settings.logging.label"),
            description: t("settings.logging.description"),
            keywords: [t("settings.logging.keywords")],
          },
          {
            id: "logs",
            kind: "logs",
            label: t("settings.logs.label"),
            visible: (s) => s.debugging.logging,
            keywords: [t("settings.logs.keywords")],
          },
        ],
      },
      {
        id: "reset",
        title: t("settings.group.reset.title"),
        items: [
          {
            id: "reset",
            kind: "reset",
            label: t("settings.reset.label"),
            description: t("settings.reset.description"),
            keywords: [t("settings.reset.keywords")],
          },
          {
            id: "reset-ask-for-groups",
            kind: "toggle",
            path: "reset.askForGroups",
            label: t("settings.resetAskForGroups.label"),
            description: t("settings.resetAskForGroups.description"),
            keywords: [t("settings.resetAskForGroups.keywords")],
          },
        ],
      },
    ],
  },
];
