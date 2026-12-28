import { useState } from "react";
import { commands } from "../../shared/ipc";
import { useTranslation } from "../i18n";
import type { ResetItem } from "../schema";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import type { ControlProps } from "./index";
import styles from "./controls.module.css";

/** How long "reset" shows before it fades. */
const SHOWN_MS = 3000;

/** The two resets: what each puts back, and what it leaves. */
const RESETS = {
  all: {
    button: "settings.resetAll.button",
    title: "settings.resetAll.title",
    body: ["settings.resetAll.body", "settings.resetAll.keep"],
    done: "settings.resetAll.done",
  },
  styles: {
    button: "settings.resetStyles.button",
    title: "settings.resetStyles.title",
    body: ["settings.resetStyles.body", "settings.resetStyles.keep"],
    done: "settings.resetStyles.done",
  },
} as const;

/**
 * Settings › About › Reset (PLAN 3V.3, Razorcat's): every setting, or only
 * the styles, as installed, after asking. Done, a success alert says so and
 * fades; a failure stays, as an error.
 */
export function ResetButtons({ id, disabled }: ControlProps<ResetItem>) {
  const t = useTranslation();
  const [asking, setAsking] = useState<keyof typeof RESETS | null>(null);
  const [message, setMessage] = useState<{ done: keyof typeof RESETS } | { error: string } | null>(
    null,
  );

  const reset = (which: keyof typeof RESETS) => {
    setAsking(null);
    commands
      .resetSettings(which === "styles")
      .then((r) => setMessage(r.status === "ok" ? { done: which } : { error: r.error }))
      .catch((e: unknown) => setMessage({ error: String(e) }));
  };

  return (
    <div id={id} className={styles.stack}>
      <div className={styles.buttonRow}>
        {(["all", "styles"] as const).map((which) => (
          <button
            key={which}
            type="button"
            className={styles.button}
            disabled={disabled}
            onClick={() => {
              setMessage(null);
              setAsking(which);
            }}
          >
            {t(RESETS[which].button)}
          </button>
        ))}
      </div>
      {message &&
        ("error" in message ? (
          <Alert tone="error">{message.error}</Alert>
        ) : (
          <Alert tone="success" fadeAfter={SHOWN_MS} onGone={() => setMessage(null)}>
            {t(RESETS[message.done].done)}
          </Alert>
        ))}
      {asking && (
        <ConfirmDialog
          title={t(RESETS[asking].title)}
          confirm={t("common.reset")}
          onConfirm={() => reset(asking)}
          onCancel={() => setAsking(null)}
        >
          {RESETS[asking].body.map((p) => (
            <p key={p}>{t(p)}</p>
          ))}
        </ConfirmDialog>
      )}
    </div>
  );
}
