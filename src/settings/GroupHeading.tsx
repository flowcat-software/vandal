import { useState } from "react";
import { ToolIcon } from "../markup/toolIcons";
import { commands } from "../shared/ipc";
import { useTranslation } from "./i18n";
import { Alert } from "./controls/Alert";
import { ConfirmDialog } from "./controls/ConfirmDialog";
import controls from "./controls/controls.module.css";
import { groupDiffers, resetGroup } from "./groupReset";
import type { Group } from "./schema";
import { useSettingsStore } from "./store";
import styles from "./SettingsApp.module.css";

/** How long "reset" shows before it fades. */
const SHOWN_MS = 3000;

/**
 * A group's heading, with its Reset (PLAN 3V.4, Razorcat's) while any of its
 * settings differs from how it was installed (`resettable`: not search
 * results' groups). It asks first, unless "Don't ask again" was ticked
 * (Settings › About › Reset turns asking back on). A group with no title has
 * the Reset alone, called by `name`, its page's.
 */
export function GroupHeading({
  group,
  name,
  resettable,
}: {
  group: Group;
  name: string;
  resettable: boolean;
}) {
  const t = useTranslation();
  const settings = useSettingsStore((s) => s.settings!);
  const defaults = useSettingsStore((s) => s.defaults);
  const [asking, setAsking] = useState(false);
  const [stopAsking, setStopAsking] = useState(false);
  const [message, setMessage] = useState<{ error: string | null } | null>(null);
  const shown = resettable && defaults !== null && groupDiffers(group, settings, defaults);
  if (!group.title && !shown && !message) return null;

  const reset = (thenStopAsking: boolean) => {
    setAsking(false);
    if (!defaults) return;
    const next = resetGroup(group, settings, defaults);
    const stored = thenStopAsking
      ? { ...next, reset: { ...next.reset, askForGroups: false } }
      : next;
    commands
      .updateSettings(stored)
      .then((r) => setMessage({ error: r.status === "error" ? r.error : null }))
      .catch((e: unknown) => setMessage({ error: String(e) }));
  };

  return (
    <>
      <div className={styles.groupHead}>
        {group.title ? (
          <h2 className={styles.groupTitle}>
            {(group.tool || group.icon) && (
              <span className={styles.groupIcon}>
                {group.tool ? <ToolIcon tool={group.tool} /> : group.icon}
              </span>
            )}
            {group.title}
          </h2>
        ) : (
          <span />
        )}
        {shown && (
          <button
            type="button"
            className={controls.linkButton}
            aria-label={t("settings.resetGroup.action", { name })}
            title={t("settings.resetGroup.tooltip", { name })}
            onClick={() => {
              setMessage(null);
              if (settings.reset.askForGroups) {
                setStopAsking(false);
                setAsking(true);
              } else reset(false);
            }}
          >
            {t("common.reset")}
          </button>
        )}
      </div>
      {message && (
        <div className={styles.groupMessage}>
          {message.error !== null ? (
            <Alert tone="error">{message.error}</Alert>
          ) : (
            <Alert tone="success" fadeAfter={SHOWN_MS} onGone={() => setMessage(null)}>
              {t("settings.resetGroup.success", { name })}
            </Alert>
          )}
        </div>
      )}
      {asking && (
        <ConfirmDialog
          title={t("settings.resetGroup.title", { name })}
          confirm={t("common.reset")}
          onConfirm={() => reset(stopAsking)}
          onCancel={() => setAsking(false)}
        >
          <p>{t("settings.resetGroup.description", { name })}</p>
          <label className={controls.dialogCheck}>
            <input
              type="checkbox"
              checked={stopAsking}
              onChange={(e) => setStopAsking(e.target.checked)}
            />
            {t("settings.resetGroup.neverAsk")}
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
