import { arrowGeometry } from "../../markup/geometry";
import {
  clampHeadShape,
  headStyleLabel,
  HEAD_LENGTH,
  HEAD_WIDTH,
  MAX_HEAD_LABEL,
  MAX_HEAD_STYLES,
  type HeadStyle,
} from "../../markup/headStyles";
import type { ArrowHead, HeadShape } from "../../markup/model/types";
import { tEnglish, useTranslation } from "../i18n";
import { PlusIcon } from "../icons";
import type { ArrowHeadsItem } from "../schema";
import { useSettingsStore } from "../store";
import type { ControlProps } from "./index";
import { Switch } from "./Switch";
import { moved, RowButtons, typedNumber, ValueField } from "./StyleList";
import { useDraft } from "./useDraft";
import styles from "./controls.module.css";

/**
 * The arrow's head styles (PLAN 3W): the options bar's list, in its order.
 * Each row previews its style on thin, medium and thick lines as you type;
 * Rust keeps the values within the limits when they're saved.
 */
export function ArrowHeadsSetting({ item, id, disabled }: ControlProps<ArrowHeadsItem>) {
  const t = useTranslation();
  const list = useSettingsStore((s) => s.settings!.styles.arrowHeads);
  const set = useSettingsStore((s) => s.set);
  const update = (next: HeadStyle[]) => void set(item.path as never, next as never);
  const change = (i: number, patch: Partial<HeadStyle>) =>
    update(list.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  const move = (i: number, by: number) => update(moved(list, i, by));

  return (
    <div id={id} className={styles.headStyles}>
      {list.map((h, i) => (
        <HeadRow
          // By position: a row's drafts follow the style it shows (useDraft).
          key={i}
          style={h}
          index={i}
          count={list.length}
          disabled={disabled}
          onChange={(patch) => change(i, patch)}
          onMove={(by) => move(i, by)}
          onRemove={() => update(list.filter((_, j) => j !== i))}
        />
      ))}
      <button
        type="button"
        className={styles.headAdd}
        disabled={disabled || list.length >= MAX_HEAD_STYLES}
        title={
          list.length >= MAX_HEAD_STYLES
            ? t("settings.style.max", { max: MAX_HEAD_STYLES })
            : undefined
        }
        onClick={() =>
          update([
            ...list,
            {
              label: tEnglish("style.number", { number: list.length + 1 }),
              head: "filled",
              width: 100,
              length: 100,
            },
          ])
        }
      >
        <PlusIcon />
        {t("settings.style.add")}
      </button>
      <p className={styles.help}>
        {t("settings.style.arrowHelp", {
          minWidth: HEAD_WIDTH.min,
          maxWidth: HEAD_WIDTH.max,
          minLength: HEAD_LENGTH.min,
          maxLength: HEAD_LENGTH.max,
        })}
      </p>
    </div>
  );
}

function HeadRow({
  style,
  index,
  count,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  style: HeadStyle;
  index: number;
  count: number;
  disabled: boolean;
  onChange: (patch: Partial<HeadStyle>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const t = useTranslation();
  const displayLabel = headStyleLabel(style, t);
  const [label, setLabel] = useDraft(displayLabel);
  const [width, setWidth] = useDraft(String(style.width));
  const [length, setLength] = useDraft(String(style.length));
  const num = (text: string, fallback: number) => typedNumber(text, fallback, "%");
  // The preview follows what's typed, within the limits Rust will apply.
  const shape = clampHeadShape({
    width: num(width, style.width),
    length: num(length, style.length),
  });
  const commit = () => {
    const patch: Partial<HeadStyle> = {};
    if (label.trim() !== displayLabel) patch.label = label.trim();
    if (shape.width !== style.width) patch.width = shape.width;
    if (shape.length !== style.length) patch.length = shape.length;
    if (Object.keys(patch).length) onChange(patch);
    else revert();
  };
  const revert = () => {
    setLabel(displayLabel);
    setWidth(String(style.width));
    setLength(String(style.length));
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") commit();
    if (e.key === "Escape") revert();
  };
  const name = displayLabel || t("style.number", { number: index + 1 });

  return (
    <div className={styles.styleRow}>
      <HeadPreview head={style.head} shape={shape} />
      <span className={styles.styleMain}>
        <input
          className={`${styles.input} ${styles.styleLabel}`}
          value={label}
          maxLength={MAX_HEAD_LABEL}
          aria-label={t("settings.style.label", { index: index + 1 })}
          spellCheck={false}
          disabled={disabled}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={commit}
          onKeyDown={keys}
        />
        <span className={styles.styleFields}>
          <label className={styles.headOpen}>
            {t("settings.style.open")}
            <Switch
              checked={style.head === "open"}
              showState={false}
              disabled={disabled}
              label={t("settings.style.openLabel", { name })}
              onChange={(open) => onChange({ head: open ? "open" : "filled" })}
            />
          </label>
          <span className={styles.styleFieldGroup}>
            <ValueField
              label={t("settings.style.width")}
              unit="%"
              title={t("settings.style.widthRange", HEAD_WIDTH)}
              ariaLabel={t("settings.style.widthLabel", { name })}
              value={width}
              disabled={disabled}
              onChange={setWidth}
              onCommit={commit}
              onKeyDown={keys}
            />
            <ValueField
              label={t("settings.style.length")}
              unit="%"
              title={t("settings.style.lengthRange", HEAD_LENGTH)}
              ariaLabel={t("settings.style.lengthLabel", { name })}
              value={length}
              disabled={disabled}
              onChange={setLength}
              onCommit={commit}
              onKeyDown={keys}
            />
          </span>
        </span>
      </span>
      <RowButtons
        name={name}
        index={index}
        count={count}
        disabled={disabled}
        canRemove={count > 1}
        removeTitle={t("settings.style.minimum")}
        onMove={onMove}
        onRemove={onRemove}
      />
    </div>
  );
}

/** The preview: one arrow on a medium line (the options bar shows the rest). */
const PREVIEW_WIDTH = 4;
const PREVIEW_LENGTH = 64;

function previewArrow(head: ArrowHead, shape: HeadShape) {
  return arrowGeometry(
    { x: PREVIEW_WIDTH / 2, y: 0 },
    { x: PREVIEW_LENGTH - PREVIEW_WIDTH / 2, y: 0 },
    head,
    PREVIEW_WIDTH,
    "end",
    undefined,
    shape,
  );
}

/**
 * Half the preview's height: room for the widest head allowed (open heads'
 * strokes included), so every style shows at the same scale.
 */
const PREVIEW_HALF = Math.max(
  ...(["filled", "open"] as const).flatMap((head) =>
    previewArrow(head, { width: HEAD_WIDTH.max, length: 100 }).heads.flatMap((pts) =>
      pts.map((p) => Math.abs(p.y) + PREVIEW_WIDTH / 2),
    ),
  ),
);

/** The style drawn by the canvas's own geometry, so it looks as it will. */
function HeadPreview({ head, shape }: { head: ArrowHead; shape: HeadShape }) {
  const g = previewArrow(head, shape);
  if (g.shaft.kind !== "line") return null;
  const [x1, y1, x2, y2] = g.shaft.points;
  const wings = g.heads.map(([l, t, r]) => `M${l.x} ${l.y}L${t.x} ${t.y}L${r.x} ${r.y}`);
  const h = Math.ceil(PREVIEW_HALF);
  return (
    <svg
      className={styles.stylePreview}
      viewBox={`0 ${-h} ${PREVIEW_LENGTH} ${2 * h}`}
      strokeWidth={PREVIEW_WIDTH}
      aria-hidden
    >
      <path d={`M${x1} ${y1}L${x2} ${y2}${head === "open" ? wings.join("") : ""}`} />
      {head === "filled" && <path className={styles.headFill} d={`${wings.join("Z")}Z`} />}
    </svg>
  );
}
