import { useEffect, useState } from "react";
import { fileSize } from "../../shared/fileSize";
import { commands } from "../../shared/ipc";
import { useTranslation } from "../i18n";
import type { LogsItem } from "../schema";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import type { ControlProps } from "./index";
import styles from "./controls.module.css";

/** How long "cleared" shows before it fades. */
const SHOWN_MS = 3000;

/**
 * Settings › About › Debugging (PLAN 3V.8, Razorcat's): the folder's size,
 * and buttons to open it (to send a report) or clear it, after asking.
 * Cleared, a success alert says so and fades; a failure stays, as an error.
 */
export function LogButtons({ id, disabled }: ControlProps<LogsItem>) {
  const t = useTranslation();
  const [bytes, setBytes] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<{ error: string | null } | null>(null);

  const measure = () => void commands.logsSize().then(setBytes);
  useEffect(measure, []);

  const clear = () => {
    setAsking(false);
    commands
      .clearLogs()
      .then((r) => setMessage({ error: r.status === "error" ? r.error : null }))
      .catch((e: unknown) => setMessage({ error: String(e) }))
      .finally(measure);
  };

  return (
    <div id={id} className={styles.stack}>
      <div className={styles.buttonRow}>
        <button
          type="button"
          className={styles.button}
          disabled={disabled}
          onClick={() => void commands.openLogsFolder()}
        >
          {t("settings.logs.open")}
        </button>
        <button
          type="button"
          className={styles.button}
          disabled={disabled}
          onClick={() => {
            setMessage(null);
            setAsking(true);
          }}
        >
          {t("settings.logs.clear")}
        </button>
      </div>
      {bytes !== null && (
        <p className={styles.aboutMeta}>{t("settings.logs.size", { size: fileSize(bytes) })}</p>
      )}
      {message &&
        (message.error !== null ? (
          <Alert tone="error">{message.error}</Alert>
        ) : (
          <Alert tone="success" fadeAfter={SHOWN_MS} onGone={() => setMessage(null)}>
            {t("settings.logs.done")}
          </Alert>
        ))}
      {asking && (
        <ConfirmDialog
          title={t("settings.logs.confirmTitle")}
          confirm={t("settings.clear")}
          onConfirm={clear}
          onCancel={() => setAsking(false)}
        >
          {t("settings.logs.confirmText")}
        </ConfirmDialog>
      )}
    </div>
  );
}
