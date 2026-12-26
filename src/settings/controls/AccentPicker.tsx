import { useEffect, useRef, useState } from "react";
import { ColorPicker } from "../../markup/ColorPicker";
import { boxOf, useMenuPlacement } from "../../markup/menuPlacement";
import { usePopover } from "../../markup/usePopover";
import markup from "../../markup/options.module.css";
import { commands, events, type WindowsAccent } from "../../shared/ipc";
import { useTranslation } from "../i18n";
import type { AccentItem } from "../schema";
import { useSetting } from "../store";
import type { ControlProps } from "./index";
import styles from "./controls.module.css";

/** Windows 11's accent palette, a few of each hue family. */
const PRESETS = [
  { color: "#1f6fe5", name: "settings.accent.blue" },
  { color: "#8764b8", name: "settings.accent.purple" },
  { color: "#c239b3", name: "settings.accent.pink" },
  { color: "#d13438", name: "settings.accent.red" },
  { color: "#ca5010", name: "settings.accent.orange" },
  { color: "#107c10", name: "settings.accent.green" },
  { color: "#038387", name: "settings.accent.teal" },
  { color: "#69797e", name: "settings.accent.graphite" },
] as const;

/**
 * The accent color (PLAN 3A.2): the Windows accent (default), a preset, or
 * any color from the picker.
 */
export function AccentPicker({ item, id, disabled }: ControlProps<AccentItem>) {
  const t = useTranslation();
  const [accent, setAccent] = useSetting(item.path);
  const [windows, setWindows] = useState<WindowsAccent | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const customRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void commands.windowsAccent().then(setWindows);
    const off = events.windowsAccentChanged.listen(({ payload }) => setWindows(payload));
    return () => void off.then((f) => f());
  }, []);

  const preset = PRESETS.find((p) => p.color === accent);
  const custom = accent !== "windows" && !preset ? accent : null;
  const caption =
    accent === "windows"
      ? windows
        ? t("settings.accent.windows")
        : t("settings.accent.unavailable")
      : preset
        ? t(preset.name)
        : t("settings.accent.custom", { color: accent });

  return (
    <div className={styles.controlGroup}>
      <div id={id} className={styles.palette} role="radiogroup" aria-label={item.label}>
        <button
          type="button"
          role="radio"
          aria-checked={accent === "windows"}
          className={`${styles.paletteSwatch} ${styles.accentWindows}`}
          style={{ background: windows?.light ?? "#1f6fe5" }}
          title={t("settings.accent.windows")}
          aria-label={t("settings.accent.windows")}
          disabled={disabled}
          onClick={() => setAccent("windows")}
        >
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M2 3.5l5-.7v4.7H2zM7.8 2.7L14 2v5.5H7.8zM2 8.5h5v4.7l-5-.7zM7.8 8.5H14V14l-6.2-.8z" />
          </svg>
        </button>
        <span className={styles.accentGap} />
        {PRESETS.map((p) => (
          <button
            key={p.color}
            type="button"
            role="radio"
            aria-checked={accent === p.color}
            className={styles.paletteSwatch}
            style={{ background: p.color }}
            title={t(p.name)}
            aria-label={t(p.name)}
            disabled={disabled}
            onClick={() => setAccent(p.color)}
          />
        ))}
        <button
          ref={customRef}
          type="button"
          role="radio"
          aria-checked={!!custom}
          className={markup.customSwatch}
          data-custom={custom ? "" : undefined}
          style={custom ? ({ "--custom": custom } as React.CSSProperties) : undefined}
          title={t("settings.accent.customColor")}
          aria-label={t("settings.accent.customColor")}
          disabled={disabled}
          onClick={() => setEditing(custom ?? windows?.light ?? "#1f6fe5")}
        />
      </div>
      <span className={styles.help}>{caption}</span>
      {editing && (
        <AccentPopover
          color={editing}
          anchor={() => boxOf(customRef.current)}
          onDraft={setEditing}
          onDone={(keep) => {
            if (keep) setAccent(editing);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function AccentPopover({
  color,
  anchor,
  onDraft,
  onDone,
}: {
  color: string;
  anchor: () => ReturnType<typeof boxOf>;
  onDraft: (color: string) => void;
  onDone: (keep: boolean) => void;
}) {
  const t = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useMenuPlacement(true, ref, anchor);
  // Enter or a click elsewhere keeps; Esc cancels.
  usePopover(true, ref, onDone, "keep");
  return (
    <div
      ref={ref}
      className={`${markup.menu} ${markup.colorMenu}`}
      role="dialog"
      aria-label={t("settings.accent.dialog")}
    >
      <ColorPicker value={color} onChange={onDraft} />
      <div className={markup.colorActions}>
        <span className={markup.spacer} />
        <button type="button" className={markup.ghostButton} onClick={() => onDone(false)}>
          {t("common.cancel")}
        </button>
        <button type="button" className={markup.accentButton} onClick={() => onDone(true)}>
          {t("common.done")}
        </button>
      </div>
    </div>
  );
}
