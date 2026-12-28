import { useTranslation } from "../i18n";
import styles from "./controls.module.css";

interface Props {
  id?: string;
  checked: boolean;
  disabled?: boolean;
  /** For screen readers when no <label> points at it. */
  label?: string;
  /** Write "On" / "Off" beside it (not where its own label says what it is). */
  showState?: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off switch with its state written beside it. */
export function Switch({ id, checked, disabled, label, showState = true, onChange }: Props) {
  const t = useTranslation();
  return (
    <div className={styles.toggleWrap}>
      {showState && (
        <span className={styles.toggleState} aria-hidden>
          {checked ? t("settings.switch.on") : t("settings.switch.off")}
        </span>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={styles.switch}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.thumb} />
      </button>
    </div>
  );
}
