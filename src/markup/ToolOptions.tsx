import { useTranslation, type MessageKey } from "../shared/i18n";
import { ColorControls } from "./ColorControls";
import { hint } from "./HintLine";
import { useRef, type ReactNode } from "react";
import { Dropdown } from "./Dropdown";
import { useDoc } from "./model/store";
import { FontPickerControl } from "./FontPickerControl";
import {
  STANDARD_HEAD,
  type ArrowHead,
  type CalloutEnd,
  type CalloutShape,
  type DashPattern,
  type HeadShape,
  type RedactMode,
  type ShapeFill,
  type SpotlightShape,
  type TextAlign,
} from "./model/types";
import { dashStyleLabel, matchingDash, svgDash, type DashStyle } from "./dashStyles";
import { headStyleLabel, headIcon, matchingStyle } from "./headStyles";
import { NumberPickerControl } from "./NumberPickerControl";
import {
  BLOCK_SIZE_ICON,
  BLUR_RADIUS_ICON,
  CORNER_ICON,
  DARKNESS_ICON,
  LINE_STYLE_ICON,
  LINE_WIDTH_ICON,
  TEXT_SIZE_ICON,
} from "./pickerIcons";
import { StepOptions } from "./StepOptions";
import { TextRedactToggle } from "./TextRedactToggle";
import {
  applyStyle,
  beginStyleDrag,
  endStyleDrag,
  styleTarget,
  targetSections,
  targetValues,
} from "./restyle";
import {
  dashStylesFor,
  fontChoices,
  strengthPickerFor,
  useStyleConfig,
  widthPickerFor,
} from "./styles";
import { useToolStore } from "./toolStore";
import { useHeldKeys } from "./useHeldKeys";
import { useLineStarts } from "./useLineStarts";
import styles from "./options.module.css";

const ALIGNS: { id: TextAlign; label: MessageKey; path: string }[] = [
  { id: "left", label: "options.alignLeft", path: "M4 6h16M4 10h10M4 14h16M4 18h10" },
  { id: "center", label: "options.alignCenter", path: "M4 6h16M7 10h10M4 14h16M7 18h10" },
  { id: "right", label: "options.alignRight", path: "M4 6h16M10 10h10M4 14h16M10 18h10" },
];

const FILLS: { id: ShapeFill; label: MessageKey; icon: ReactNode }[] = [
  { id: "none", label: "options.border", icon: <rect x="4" y="6" width="16" height="12" rx="1" /> },
  {
    id: "solid",
    label: "options.filled",
    icon: <rect x="4" y="6" width="16" height="12" rx="1" className={styles.solid} />,
  },
  {
    id: "both",
    label: "options.borderFill",
    icon: (
      <>
        <rect x="4" y="6" width="16" height="12" rx="1" className={styles.tint} />
        <rect x="4" y="6" width="16" height="12" rx="1" />
      </>
    ),
  },
];

const REDACT_MODES: { id: RedactMode; label: MessageKey; icon: ReactNode }[] = [
  {
    id: "solid",
    label: "redact.solid",
    icon: <rect x="4" y="4" width="16" height="16" className={styles.solid} />,
  },
  {
    id: "pixelate",
    label: "redact.pixelate",
    icon: (
      <>
        <path
          d="M4 4h5.3v5.3H4zM14.7 4H20v5.3h-5.3zM9.3 9.3h5.4v5.4H9.3zM4 14.7h5.3V20H4zM14.7 14.7H20V20h-5.3z"
          className={styles.solid}
        />
        <rect x="4" y="4" width="16" height="16" />
      </>
    ),
  },
  {
    id: "blur",
    label: "redact.blur",
    icon: (
      <>
        <circle cx="12" cy="12" r="8" className={styles.tint} />
        <circle cx="12" cy="12" r="4.5" className={styles.solid} opacity="0.6" />
      </>
    ),
  },
];

const SPOTLIGHT_SHAPES: { id: SpotlightShape; label: MessageKey; icon: ReactNode }[] = [
  { id: "rect", label: "tool.rect", icon: <rect x="4" y="6" width="16" height="12" rx="1" /> },
  { id: "ellipse", label: "tool.ellipse", icon: <ellipse cx="12" cy="12" rx="8" ry="6" /> },
];

/** A callout's shapes (PLAN 3E.3, 3E.11). */
// Each with its pointer down to the right (Richard's mockup); the text is left off.
const CALLOUT_SHAPES: { id: CalloutShape; label: MessageKey; icon: ReactNode }[] = [
  {
    id: "outline",
    label: "options.outlinedBox",
    icon: (
      <>
        <rect x="2.5" y="3" width="12" height="8" rx="2" />
        <path d="M9 11l9.5 9.5M14 20.5h4.5V16" />
      </>
    ),
  },
  {
    id: "box",
    label: "options.filledBox",
    icon: (
      <>
        <rect x="2.5" y="3" width="12" height="8" rx="2" className={styles.solid} />
        <path d="M9 11l9.5 9.5M14 20.5h4.5V16" />
      </>
    ),
  },
  {
    id: "underline",
    label: "options.underline",
    icon: <path d="M2 7h11l8 8M16.5 15H21v-4.5" />,
  },
];

/** A callout pointer's ends (PLAN 3E.2), pointing up and to the right like the tool's own. */
const POINTER_ENDS: { id: CalloutEnd; label: MessageKey; icon: ReactNode }[] = [
  { id: "line", label: "options.plainEnd", icon: <path d="M4 20L19 5" /> },
  {
    id: "arrow",
    label: "tool.arrow",
    icon: (
      <>
        <path d="M4 20l11-11" />
        <path d="M20 4l-2.5 8.5-6-6z" className={styles.solid} />
      </>
    ),
  },
  {
    id: "dot",
    label: "options.dot",
    icon: (
      <>
        <path d="M4 20l12-12" />
        <circle cx="17" cy="7" r="3.5" className={styles.solid} />
      </>
    ),
  },
];

/**
 * The options for what's being drawn or selected (mockup: ToolOptions):
 * colors, line width, fill and arrow head. Shared by quick edit and the editor.
 * `compact`: quick edit's bar, where a callout's text styling always starts a
 * new line.
 */
export function ToolOptions({ compact = false }: { compact?: boolean }) {
  const t = useTranslation();
  const doc = useDoc((s) => s.doc);
  const selection = useDoc((s) => s.selection);
  const tool = useToolStore((s) => s.tool);
  const editing = useToolStore((s) => s.editing?.id ?? null);
  // The groups wrap to more rows when the bar is narrow (PLAN 2C).
  const rootRef = useRef<HTMLDivElement>(null);
  useLineStarts(rootRef);
  // Re-render when a tool's remembered style changes: the whole store, so a
  // new remembered style can't be missed (the step font and the corner radii
  // once were, and their pickers didn't follow).
  useToolStore();
  const config = useStyleConfig();
  const held = useHeldKeys();
  const hints = config.showShortcutHints;

  const target = styleTarget(doc, selection, tool, editing);
  if (!target) {
    // Nothing to style: the status bar's hint line says what to do.
    return <div className={styles.options} />;
  }

  const values = targetValues(target, doc);
  const show = targetSections(target);
  const widthPicker = widthPickerFor(target.tool, config);
  // With no dash styles, only a dashed mark needs the picker (to go solid).
  const dashList = show.dash ? dashStylesFor(target.tool, config) : [];
  const dashes = (dashList.length > 0 || values.dash) && dashList;
  const strengthPicker = values.redact && strengthPickerFor(values.redact.mode, config);
  const text = values.text;
  const step = show.step ? values.step : null;
  // Rectangles, after the width, and rectangular spotlights, after the shape (PLAN 3D.17).
  // A callout's digits are its text size, Shift+digits its thickness and
  // Alt+digits its font (PLAN 3E), so its corners have no key.
  const callout = show.callout;
  const corner = show.corner && values.corner !== null && (
    <span className={styles.hintArea} {...hint(callout ? "corner.callout" : "corner")}>
      <NumberPickerControl
        icon={CORNER_ICON}
        iconAlways
        picker={config.styles.cornerRadius}
        value={values.corner}
        unit="px"
        label={t("options.cornerRadius")}
        showKeys={hints && held.alt && !callout}
        hints={hints}
        keyModifier={callout ? null : "Alt+"}
        onPick={(cornerRadius) => applyStyle({ cornerRadius })}
        onDragStart={beginStyleDrag}
        onDragEnd={endStyleDrag}
      />
    </span>
  );

  const colors = <ColorControls target={target} values={values} show={show} held={held} />;
  // Text's font and size, and its bold, italic and alignment.
  const textPickers = text && (
    <div className={styles.section}>
      <span className={styles.hintArea} {...hint("font")}>
        <FontPickerControl
          picker={config.styles.font}
          fonts={fontChoices(config)}
          value={text.fontFamily}
          showKeys={hints && held.alt}
          hints={hints}
          onPick={(fontFamily) => applyStyle({ fontFamily })}
        />
      </span>
      <span className={styles.hintArea} {...hint(callout ? "callout.size" : "size")}>
        <NumberPickerControl
          icon={TEXT_SIZE_ICON}
          picker={config.styles.fontSize}
          value={text.fontSize}
          unit="pt"
          label={t("options.textSize")}
          showKeys={hints && held.digit && !held.shiftDigit}
          hints={hints}
          onPick={(fontSize) => applyStyle({ fontSize })}
          onDragStart={beginStyleDrag}
          onDragEnd={endStyleDrag}
        />
      </span>
    </div>
  );
  const textStyle = text && (
    <>
      <div className={styles.section}>
        <div className={styles.group}>
          <button
            type="button"
            className={`${styles.toggle} ${styles.letter}`}
            aria-pressed={text.bold}
            {...hint("bold")}
            aria-label={t("options.bold")}
            title={t("options.bold") + (hints ? " (Ctrl+B)" : "")}
            onClick={() => applyStyle({ bold: !text.bold })}
          >
            <b>B</b>
          </button>
          <button
            type="button"
            className={`${styles.toggle} ${styles.letter}`}
            aria-pressed={text.italic}
            {...hint("italic")}
            aria-label={t("options.italic")}
            title={t("options.italic") + (hints ? " (Ctrl+I)" : "")}
            onClick={() => applyStyle({ italic: !text.italic })}
          >
            <i>I</i>
          </button>
        </div>
      </div>
      <div className={styles.section}>
        <div className={styles.group}>
          {show.textBox && (
            <button
              type="button"
              className={styles.toggle}
              aria-pressed={text.background}
              {...hint("box")}
              aria-label={t("options.backgroundBox")}
              title={t("options.backgroundBox")}
              onClick={() => applyStyle({ background: !text.background })}
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <rect x="3" y="5" width="18" height="14" rx="2" className={styles.tint} />
                <path d="M8 16l4-9 4 9M9.5 13h5" />
              </svg>
            </button>
          )}
          {ALIGNS.map((al) => (
            <button
              key={al.id}
              type="button"
              className={styles.toggle}
              aria-pressed={text.align === al.id}
              {...hint("align")}
              aria-label={t(al.label)}
              title={t(al.label)}
              onClick={() => applyStyle({ align: al.id })}
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={al.path} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </>
  );

  // A callout: shape and end, thickness and corners, then its text (Richard's order).
  const shapeAndWidth = (
    <>
      {callout && values.callout && (
        <div className={styles.section}>
          <div className={styles.group} {...hint("callout.shape")}>
            {CALLOUT_SHAPES.map((sh) => (
              <button
                key={sh.id}
                type="button"
                className={styles.toggle}
                aria-pressed={values.callout?.shape === sh.id}
                aria-label={t(sh.label)}
                title={t(sh.label)}
                onClick={() => applyStyle({ calloutShape: sh.id })}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  {sh.icon}
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
      {callout && values.callout && (
        <div className={styles.section}>
          <div className={styles.group} {...hint("callout.end")}>
            {POINTER_ENDS.map((e) => (
              <button
                key={e.id}
                type="button"
                className={styles.toggle}
                aria-pressed={values.callout?.end === e.id}
                aria-label={t(e.label)}
                title={t(e.label)}
                onClick={() => applyStyle({ pointerEnd: e.id })}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  {e.icon}
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {show.width && values.width !== null && (
        <div className={styles.section}>
          <span className={styles.hintArea} {...hint(callout ? "callout.width" : "width")}>
            <NumberPickerControl
              icon={LINE_WIDTH_ICON}
              picker={widthPicker}
              value={values.width}
              unit="px"
              label={callout ? t("options.pointerWidth") : t("options.lineWidth")}
              lines
              showKeys={hints && held.digit && (callout ? held.shiftDigit : !held.shiftDigit)}
              hints={hints}
              keyModifier={callout ? "Shift+" : ""}
              onPick={(width) => applyStyle({ width })}
              onDragStart={beginStyleDrag}
              onDragEnd={endStyleDrag}
            />
          </span>
          {dashes && (
            <span className={styles.hintArea} {...hint("dash")}>
              <span className={styles.iconPicker}>
                {LINE_STYLE_ICON}
                <DashPicker dash={values.dash} list={dashes} />
              </span>
            </span>
          )}
          {corner}
        </div>
      )}
    </>
  );
  // In quick edit a callout's text styling always starts a second line, and
  // the bar is only as wide as its wider line (one long row felt
  // overwhelming there). A wrapping row is sized as if it were one line, so
  // the lines are stacked instead.
  const stacked = compact && callout && show.text;

  return (
    // Clicks here must not take focus: text being typed keeps it, and Space
    // keeps panning instead of pressing a button.
    <div
      ref={rootRef}
      className={`${styles.options} ${stacked ? styles.stacked : ""}`}
      onMouseDown={(e) => {
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      }}
    >
      {stacked ? <div className={styles.stackedLine}>{shapeAndWidth}</div> : shapeAndWidth}

      {show.text &&
        (callout ? (
          // A callout's styling (text, then colors) wraps to the next line as
          // one, under its shape controls (Richard: it looks more organized).
          // In quick edit it always does (see `stacked`).
          <div className={`${styles.section} ${styles.run}`}>
            {textPickers}
            {textStyle}
            {show.color && colors}
          </div>
        ) : (
          textPickers
        ))}

      {step && (
        <StepOptions
          step={step}
          hints={hints}
          showKeys={hints && held.digit}
          showFontKeys={hints && held.alt}
        />
      )}

      {show.spotlight && values.spotlight && (
        <div className={styles.section}>
          <div className={styles.group} {...hint("spotlight.shape")}>
            {SPOTLIGHT_SHAPES.map((sh) => (
              <button
                key={sh.id}
                type="button"
                className={styles.toggle}
                aria-pressed={values.spotlight?.shape === sh.id}
                aria-label={t(sh.label)}
                title={t(sh.label)}
                onClick={() => applyStyle({ spotlightShape: sh.id })}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  {sh.icon}
                </svg>
              </button>
            ))}
          </div>
          {corner}
          <span className={styles.hintArea} {...hint("dim")}>
            <NumberPickerControl
              icon={DARKNESS_ICON}
              iconAlways
              picker={config.styles.spotlight}
              value={values.spotlight.dim}
              unit="%"
              label={t("options.darkness")}
              showKeys={hints && held.digit}
              hints={hints}
              onPick={(dim) => applyStyle({ dim })}
              onDragStart={beginStyleDrag}
              onDragEnd={endStyleDrag}
            />
          </span>
        </div>
      )}

      {show.redact && values.redact && (
        <div className={styles.section}>
          <div className={styles.group} {...hint("redact.mode")}>
            {REDACT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`${styles.toggle} ${styles.labelled}`}
                aria-pressed={values.redact?.mode === m.id}
                title={t(m.label)}
                onClick={() => applyStyle({ redactMode: m.id })}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  {m.icon}
                </svg>
                <span>{t(m.label)}</span>
              </button>
            ))}
          </div>
          {/* Selecting text is for new redactions, not ones already drawn. */}
          {target.ids.length === 0 && (
            <div className={styles.group}>
              <TextRedactToggle />
            </div>
          )}
          {strengthPicker && (
            <span className={styles.hintArea} {...hint("strength")}>
              <NumberPickerControl
                icon={values.redact.mode === "pixelate" ? BLOCK_SIZE_ICON : BLUR_RADIUS_ICON}
                picker={strengthPicker}
                value={values.redact.strength}
                unit="px"
                label={
                  values.redact.mode === "pixelate"
                    ? t("options.blockSize")
                    : t("options.blurRadius")
                }
                showKeys={hints && held.digit}
                hints={hints}
                onPick={(strength) => applyStyle({ strength })}
                onDragStart={beginStyleDrag}
                onDragEnd={endStyleDrag}
              />
            </span>
          )}
        </div>
      )}

      {show.fill && values.fill !== null && (
        <div className={styles.section}>
          <div className={styles.group} {...hint("fill")}>
            {FILLS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={styles.toggle}
                aria-pressed={values.fill === f.id}
                aria-label={t(f.label)}
                title={t(f.label)}
                onClick={() => applyStyle({ fill: f.id })}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  {f.icon}
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {show.text && !callout && textStyle}

      {show.head && values.head !== null && (
        <div className={styles.section}>
          <span className={styles.hintArea} {...hint("head")}>
            <HeadPicker head={values.head} shape={values.headShape ?? STANDARD_HEAD} />
          </span>
          <div className={styles.group}>
            <button
              type="button"
              className={styles.toggle}
              aria-pressed={values.ends !== "both"}
              {...hint("ends.one")}
              aria-label={t("options.headOne")}
              title={values.ends === "both" ? t("options.headOne") : t("options.headFlip")}
              // Clicking it again moves the head to the other end.
              onClick={() => applyStyle({ ends: values.ends === "end" ? "start" : "end" })}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden
                style={values.ends === "start" ? { transform: "scaleX(-1)" } : undefined}
              >
                <path d="M4 12h15M14 7l5 5-5 5" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.toggle}
              aria-pressed={values.ends === "both"}
              {...hint("ends.both")}
              aria-label={t("options.headBoth")}
              title={t("options.headBoth")}
              onClick={() => applyStyle({ ends: "both" })}
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M4 12h16M15 7l5 5-5 5M9 7l-5 5 5 5" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {show.color && !callout && colors}
    </div>
  );
}

/** A dash pattern on a short line; solid for null. */
function DashIcon({ dash }: { dash: DashPattern | null }) {
  // In the icon's own units: the 2.5 stroke the CSS gives it.
  return (
    <svg className={styles.dashIcon} viewBox="0 0 32 16" aria-hidden>
      <path d="M3 8H29" strokeDasharray={svgDash(dash, 2.5)} />
    </svg>
  );
}

/** Solid, then the dash styles; "Custom" for a pattern none of them has. */
function DashPicker({ dash, list }: { dash: DashPattern | null; list: DashStyle[] }) {
  const t = useTranslation();
  const current = matchingDash(list, dash);
  const label = dash
    ? current
      ? dashStyleLabel(current, t)
      : t("options.custom")
    : t("options.solidLine");
  const row = (key: string, name: string, pattern: DashPattern | null, close: () => void) => (
    <button
      key={key}
      type="button"
      role="menuitemradio"
      aria-checked={pattern ? pattern === current : !dash}
      className={styles.menuRow}
      onClick={() => {
        applyStyle({ dash: pattern && { dash: pattern.dash, gap: pattern.gap } });
        close();
      }}
    >
      <DashIcon dash={pattern} />
      <span className={styles.menuLabel}>{name}</span>
    </button>
  );
  return (
    <Dropdown
      className={`${styles.dropdown} ${styles.dashDropdown}`}
      title={t("options.lineStyle", { style: label })}
      button={<DashIcon dash={dash} />}
    >
      {(close) => [
        row("solid", t("options.solidLine"), null, close),
        ...list.map((d, i) => row(String(i), dashStyleLabel(d, t), d, close)),
      ]}
    </Dropdown>
  );
}

/** A head style's icon, in its true proportions. */
function HeadIcon({ head, shape }: { head: ArrowHead; shape: HeadShape }) {
  const d = headIcon(head, shape);
  return (
    <svg className={styles.headIcon} viewBox="0 0 24 24" aria-hidden>
      <path d={d.shaft} />
      <path d={d.head} className={head === "filled" ? styles.solid : undefined} />
    </svg>
  );
}

function HeadPicker({ head, shape }: { head: ArrowHead; shape: HeadShape }) {
  const t = useTranslation();
  const list = useStyleConfig((c) => c.styles.arrowHeads);
  const current = matchingStyle(list, head, shape);
  return (
    <Dropdown
      className={styles.dropdown}
      title={t("options.arrowHead")}
      button={
        <>
          <HeadIcon head={head} shape={shape} />
          {/* An arrow whose style was changed or removed in Settings. */}
          <span>{current ? headStyleLabel(current, t) : t("options.custom")}</span>
        </>
      }
    >
      {(close) =>
        list.map((h, i) => (
          <button
            key={i}
            type="button"
            role="menuitemradio"
            aria-checked={h === current}
            className={styles.menuRow}
            onClick={() => {
              applyStyle({ head: h.head, headShape: { width: h.width, length: h.length } });
              close();
            }}
          >
            <HeadIcon head={h.head} shape={h} />
            <span className={styles.menuLabel}>{headStyleLabel(h, t)}</span>
          </button>
        ))
      }
    </Dropdown>
  );
}
