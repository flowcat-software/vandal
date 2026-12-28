import { useTranslation } from "../shared/i18n";
import { useState } from "react";
import { useDoc } from "../markup/model/store";
import { fitRatio, inFrame, resizeCrop, type Rect } from "./cropGeometry";
import {
  CROP_RATIOS,
  applyCrop,
  cancelCrop,
  lockedRatio,
  resetCrop,
  setCropRatio,
  showFullCapture,
  toggleCropPortrait,
  useCropStore,
} from "./cropStore";
import { tabBetweenSizeBoxes } from "./sizeTab";
import styles from "../markup/options.module.css";

/**
 * Crop mode's options bar (mockup "ToolOptions", crop): the box's size, the
 * aspect ratio (with a portrait turn), Reset, Show full capture, and Cancel /
 * Apply for mouse users (Esc / Enter).
 */
export function CropOptions() {
  const t = useTranslation();
  const draft = useCropStore((s) => s.draft);
  const frame = useCropStore((s) => s.frame);
  const start = useCropStore((s) => s.start);
  const source = useDoc((s) => s.doc.source);
  const ratioId = useCropStore((s) => s.ratio);
  const portrait = useCropStore((s) => s.portrait);
  if (!draft || !frame || !start) return null;
  const set = useCropStore.getState().setDraft;
  const ratio = lockedRatio();
  const resize = (w: number, h: number, changed: "width" | "height") =>
    set(inFrame(frame, (size, local) => resizeCrop(local.rect(draft), w, h, size, ratio, changed)));
  const resetTo = ratio ? fitRatio(start, ratio) : start;
  // Portrait turns the ratios that aren't square or the image's own, and
  // their buttons say so (9:16), so it can be picked before a ratio too.
  const turns = (id: string) => id !== "free" && id !== "original" && id !== "1:1";
  const label = (r: (typeof CROP_RATIOS)[number]) =>
    r.id === "free" || r.id === "original"
      ? t(r.label)
      : portrait && turns(r.id)
        ? r.label.split(":").reverse().join(":")
        : r.label;
  const same = (a: Rect, b: Rect) =>
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
  const full = frame.width === source.width && frame.height === source.height;

  return (
    <div className={styles.options}>
      {/* "W × H", the two boxes, the unit once: as Resize's (PLAN 3Z). */}
      <span className={styles.sizePair}>
        <span className={styles.sizeLabel} aria-hidden>
          {t("size.dimensions")}
        </span>
        <SizeField
          label={t("size.width")}
          value={draft.width}
          onChange={(w) => resize(w, draft.height, "width")}
        />
        <SizeField
          label={t("size.height")}
          value={draft.height}
          onChange={(h) => resize(draft.width, h, "height")}
        />
        <span className={styles.sizeLabel}>px</span>
      </span>
      <span className={styles.sep} />
      <div className={styles.group} role="radiogroup" aria-label={t("crop.aspect")}>
        {CROP_RATIOS.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            className={`${styles.toggle} ${styles.ratio}`}
            aria-checked={ratioId === r.id}
            aria-pressed={ratioId === r.id}
            title={
              r.id === "free"
                ? t("crop.any")
                : r.id === "original"
                  ? t("crop.imageRatio")
                  : t("crop.keep", { ratio: label(r) })
            }
            onClick={() => setCropRatio(r.id)}
          >
            {label(r)}
          </button>
        ))}
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={portrait}
          aria-label={t("crop.portrait")}
          title={t("crop.portraitTip")}
          onClick={toggleCropPortrait}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="7" y="3" width="10" height="18" rx="1.5" />
          </svg>
        </button>
      </div>
      <span className={styles.sep} />
      <button
        type="button"
        className={styles.ghostButton}
        title={t("crop.reset")}
        disabled={same(draft, resetTo) && same(frame, start)}
        onClick={resetCrop}
      >
        {t("common.reset")}
      </button>
      <button
        type="button"
        className={styles.ghostButton}
        title={t("crop.showFullTip")}
        disabled={full}
        onClick={showFullCapture}
      >
        {t("crop.showFull")}
      </button>
      <span className={styles.optionsSpacer} />
      <button
        type="button"
        className={styles.ghostButton}
        title={t("common.cancel") + " (Esc)"}
        onClick={cancelCrop}
      >
        {t("common.cancel")}
      </button>
      <button
        type="button"
        className={styles.accentButton}
        title={t("common.apply") + " (Enter)"}
        onClick={applyCrop}
      >
        {t("common.apply")}
      </button>
    </div>
  );
}

/** A px field that applies on Enter or when it loses focus. */
function SizeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  const t = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const n = Number(draft);
    if (draft !== null && Number.isFinite(n) && n >= 1) onChange(n);
    setDraft(null);
  };
  return (
    <input
      className={styles.colorField}
      inputMode="numeric"
      aria-label={t("size.px", { side: label })}
      value={draft ?? String(value)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        tabBetweenSizeBoxes(e);
        // Enter sets the size and applies the crop (Richard), as Enter in
        // Resize's boxes resizes.
        if (e.key === "Enter") {
          e.stopPropagation();
          commit();
          applyCrop();
        }
        if (e.key === "Escape") {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
    />
  );
}
