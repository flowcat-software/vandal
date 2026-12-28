import { shortcutName } from "./shortcuts";
import { useTranslation } from "../shared/i18n";
import { useRef, useState } from "react";
import { commands } from "../shared/ipc";
import { ColorPicker } from "./ColorPicker";
import { hasOwnPalette } from "./styles";
import { KEEPS_TEXT_EDITING, refocusTextEditor } from "./TextEditor";
import { useToolStore, type ToolId } from "./toolStore";
import { boxOf, useMenuPlacement } from "./menuPlacement";
import { usePopover } from "./usePopover";
import styles from "./options.module.css";

interface Props {
  palette: string[];
  index: number;
  /** Whose palette this is (its own, or the shared one). */
  tool: ToolId;
  /** The draft (the swatch shows it too). */
  color: string;
  onChange: (color: string) => void;
  /** Where the swatch sits in the swatch row. */
  left: number;
  onClose: () => void;
}

/**
 * Right-click on a preset: change or delete it. This edits the palette only,
 * not what's selected; Enter or Save keeps the change, Esc or a click
 * elsewhere drops it.
 */
export function PresetEditor({ palette, index, tool, color, onChange, left, onClose }: Props) {
  const t = useTranslation();
  const original = palette[index];
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Under the preset: `left` into the swatch row.
  useMenuPlacement(true, rootRef, () => {
    const row = boxOf(rootRef.current?.parentElement);
    return row && { ...row, left: row.left + left, width: 0 };
  });

  const finish = () => {
    onClose();
    if (useToolStore.getState().editing) refocusTextEditor();
  };

  const run = async (next: string | null) => {
    const r = await commands.editColorPreset(tool, index, next);
    if (r.status === "error") setError(r.error);
    else finish();
  };

  const changed = color !== original;
  usePopover(true, rootRef, (keep) => (keep && changed ? void run(color) : finish()), "cancel");

  const own = hasOwnPalette(tool);
  return (
    <div
      ref={rootRef}
      className={`${styles.menu} ${styles.colorMenu}`}
      role="dialog"
      aria-label={t("color.preset", { number: index + 1 })}
      {...{ [KEEPS_TEXT_EDITING]: "" }}
    >
      <div className={styles.colorCaption}>
        {t("color.preset", { number: index + 1 })} ·{" "}
        {own ? t("color.toolPalette", { tool: shortcutName(tool, t) }) : t("color.shared")}
      </div>
      <ColorPicker
        value={color}
        onChange={(c) => {
          onChange(c);
          setError(null);
        }}
      />
      {error && <div className={styles.colorError}>{error}</div>}
      <div className={styles.colorActions}>
        <button
          type="button"
          className={`${styles.ghostButton} ${styles.deleteButton}`}
          disabled={palette.length <= 1}
          title={palette.length <= 1 ? t("color.last") : t("color.delete")}
          onClick={() => void run(null)}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
          </svg>
          {t("common.delete")}
        </button>
        <span className={styles.spacer} />
        <button type="button" className={styles.ghostButton} onClick={finish}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          className={styles.accentButton}
          disabled={!changed}
          onClick={() => void run(color)}
        >
          {t("common.save")}
        </button>
      </div>
    </div>
  );
}
