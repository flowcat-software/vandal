import {
  clampDash,
  dashStyleLabel,
  DASH_GAP,
  DASH_LENGTH,
  MAX_DASH_LABEL,
  MAX_DASH_STYLES,
  svgDash,
  type DashStyle,
} from "../../markup/dashStyles";
import type { DashPattern } from "../../markup/model/types";
import { tEnglish, useTranslation } from "../i18n";
import { PlusIcon } from "../icons";
import type { DashStylesItem } from "../schema";
import { useSettingsStore } from "../store";
import type { ControlProps } from "./index";
import { moved, RowButtons, typedNumber, ValueField } from "./StyleList";
import { useDraft } from "./useDraft";
import styles from "./controls.module.css";

/** The shared dash styles (PLAN 3X): what the line style dropdown lists after Solid. */
export function DashStylesSetting({ item, id, disabled }: ControlProps<DashStylesItem>) {
  const list = useSettingsStore((s) => s.settings!.styles.dashes);
  const set = useSettingsStore((s) => s.set);
  return (
    <DashStylesList
      id={id}
      list={list}
      disabled={disabled}
      onChange={(next) => void set(item.path as never, next as never)}
    />
  );
}

/**
 * A list of dash styles, in the dropdown's order: the shared one, or a tool's
 * own ("Custom styles"). Each row previews its style as you type; Rust keeps
 * the values within the limits when they're saved. It may be emptied: Solid
 * is always there.
 */
export function DashStylesList({
  id,
  list,
  disabled,
  onChange,
}: {
  id?: string;
  list: DashStyle[];
  disabled: boolean;
  onChange: (list: DashStyle[]) => void;
}) {
  const t = useTranslation();
  const change = (i: number, patch: Partial<DashStyle>) =>
    onChange(list.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  return (
    <div id={id} className={styles.headStyles}>
      {list.map((d, i) => (
        <DashRow
          // By position: a row's drafts follow the style it shows (useDraft).
          key={i}
          style={d}
          index={i}
          count={list.length}
          disabled={disabled}
          onChange={(patch) => change(i, patch)}
          onMove={(by) => onChange(moved(list, i, by))}
          onRemove={() => onChange(list.filter((_, j) => j !== i))}
        />
      ))}
      <button
        type="button"
        className={styles.headAdd}
        disabled={disabled || list.length >= MAX_DASH_STYLES}
        title={
          list.length >= MAX_DASH_STYLES
            ? t("settings.style.max", { max: MAX_DASH_STYLES })
            : undefined
        }
        onClick={() =>
          onChange([
            ...list,
            { label: tEnglish("style.number", { number: list.length + 1 }), dash: 3, gap: 2 },
          ])
        }
      >
        <PlusIcon />
        {t("settings.style.add")}
      </button>
      <p className={styles.help}>
        {t("settings.style.dashHelp", {
          minDash: DASH_LENGTH.min,
          maxDash: DASH_LENGTH.max,
          minGap: DASH_GAP.min,
          maxGap: DASH_GAP.max,
        })}
      </p>
    </div>
  );
}

function DashRow({
  style,
  index,
  count,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  style: DashStyle;
  index: number;
  count: number;
  disabled: boolean;
  onChange: (patch: Partial<DashStyle>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const t = useTranslation();
  const displayLabel = dashStyleLabel(style, t);
  const [label, setLabel] = useDraft(displayLabel);
  const [dash, setDash] = useDraft(String(style.dash));
  const [gap, setGap] = useDraft(String(style.gap));
  // The preview follows what's typed, within the limits Rust will apply.
  const pattern = clampDash({
    dash: typedNumber(dash, style.dash),
    gap: typedNumber(gap, style.gap),
  });
  const commit = () => {
    const patch: Partial<DashStyle> = {};
    if (label.trim() !== displayLabel) patch.label = label.trim();
    if (pattern.dash !== style.dash) patch.dash = pattern.dash;
    if (pattern.gap !== style.gap) patch.gap = pattern.gap;
    if (Object.keys(patch).length) onChange(patch);
    else revert();
  };
  const revert = () => {
    setLabel(displayLabel);
    setDash(String(style.dash));
    setGap(String(style.gap));
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") commit();
    if (e.key === "Escape") revert();
  };
  const name = displayLabel || t("style.number", { number: index + 1 });

  return (
    <div className={styles.styleRow}>
      <DashPreview pattern={pattern} />
      <span className={styles.styleMain}>
        <input
          className={`${styles.input} ${styles.styleLabel}`}
          value={label}
          maxLength={MAX_DASH_LABEL}
          aria-label={t("settings.style.label", { index: index + 1 })}
          spellCheck={false}
          disabled={disabled}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={commit}
          onKeyDown={keys}
        />
        <span className={styles.styleFields}>
          <ValueField
            label={t("settings.style.dash")}
            title={t("settings.style.dashRange", DASH_LENGTH)}
            ariaLabel={t("settings.style.dashLabel", { name })}
            value={dash}
            disabled={disabled}
            onChange={setDash}
            onCommit={commit}
            onKeyDown={keys}
          />
          <ValueField
            label={t("settings.style.gap")}
            title={t("settings.style.gapRange", DASH_GAP)}
            ariaLabel={t("settings.style.gapLabel", { name })}
            value={gap}
            disabled={disabled}
            onChange={setGap}
            onCommit={commit}
            onKeyDown={keys}
          />
        </span>
      </span>
      <RowButtons
        name={name}
        index={index}
        count={count}
        disabled={disabled}
        canRemove
        onMove={onMove}
        onRemove={onRemove}
      />
    </div>
  );
}

/** The style on one medium line (the options bar shows it at every width). */
function DashPreview({ pattern }: { pattern: DashPattern }) {
  return (
    <svg className={styles.stylePreview} viewBox="0 0 64 12" aria-hidden>
      <path d="M2 6H62" strokeWidth={3} strokeDasharray={svgDash(pattern, 3)} />
    </svg>
  );
}
