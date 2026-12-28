import { useEffect, useState } from "react";
import { commands, events, type UpdateInfo } from "../../shared/ipc";
import { useTranslation, type Translate } from "../i18n";
import type { UpdatesItem } from "../schema";
import { useSettingsStore } from "../store";
import type { ControlProps } from "./index";
import styles from "./controls.module.css";

type Status =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "latest" }
  | { kind: "available"; info: UpdateInfo }
  | { kind: "downloading"; info: UpdateInfo; percent: number | null }
  | { kind: "installing"; info: UpdateInfo };

/**
 * Settings › Updates (PLAN 3P.4): what the last check found, Check now,
 * and Install and restart, with the download's progress. Rust does the work;
 * an install that returns at all was stopped, and says why.
 */
export function UpdatesCard({ id }: ControlProps<UpdatesItem>) {
  const t = useTranslation();
  const automatic = useSettingsStore((s) => s.settings!.updates.checkAutomatically);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void commands.updateAvailable().then((info) => {
      if (info) setStatus((s) => (s.kind === "idle" ? { kind: "available", info } : s));
    });
    const subscriptions = [
      events.updateAvailable.listen(({ payload }) => {
        setStatus((s) =>
          s.kind === "idle" || s.kind === "latest" ? { kind: "available", info: payload } : s,
        );
      }),
      events.updateProgress.listen(({ payload }) => {
        setStatus((s) => {
          if (s.kind !== "installing" && s.kind !== "downloading") return s;
          const { downloaded, total } = payload;
          const percent = total ? Math.min(100, Math.round((downloaded / total) * 100)) : null;
          return { kind: "downloading", info: s.info, percent };
        });
      }),
    ];
    return () => subscriptions.forEach((u) => void u.then((f) => f()));
  }, []);

  const check = async () => {
    setError(null);
    setStatus({ kind: "checking" });
    const r = await commands.updateCheck();
    if (r.status === "error") {
      setError(r.error);
      setStatus({ kind: "idle" });
    } else {
      setStatus(r.data ? { kind: "available", info: r.data } : { kind: "latest" });
    }
  };

  const install = async (info: UpdateInfo) => {
    setError(null);
    setStatus({ kind: "installing", info });
    // Only returns if something stopped it: on success Vandal exits and restarts.
    const r = await commands.updateInstall();
    if (r.status === "error") setError(r.error);
    setStatus({ kind: "available", info });
  };

  const busy =
    status.kind === "checking" || status.kind === "downloading" || status.kind === "installing";
  const info = "info" in status ? status.info : null;

  return (
    <div id={id} className={styles.updates}>
      <div className={styles.updatesRow}>
        <div className={styles.updatesText}>
          <p>{statusText(status, automatic, t)}</p>
          {status.kind === "available" && (
            <p className={styles.updatesNote}>
              {t("settings.updates.current", { version: status.info.currentVersion })}
            </p>
          )}
          {status.kind === "downloading" && (
            <progress
              className={styles.updatesProgress}
              aria-label={t("settings.updates.progress")}
              max={100}
              value={status.percent ?? undefined}
            />
          )}
          {info && (
            <button
              type="button"
              className={styles.aboutLink}
              onClick={() => void commands.openReleaseNotes(info.version)}
            >
              {t("settings.updates.notes", { version: info.version })}
            </button>
          )}
        </div>
        <div className={styles.updatesButtons}>
          {info && (
            <button
              type="button"
              className={`${styles.button} ${styles.primaryButton}`}
              disabled={busy}
              onClick={() => void install(info)}
            >
              {t("settings.updates.install")}
            </button>
          )}
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => void check()}
          >
            {t("settings.updates.check")}
          </button>
        </div>
      </div>
      {error && (
        <p className={styles.updatesError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function statusText(status: Status, automatic: boolean, t: Translate): string {
  switch (status.kind) {
    case "idle":
      return automatic ? t("settings.updates.auto") : t("settings.updates.off");
    case "checking":
      return t("settings.updates.checking");
    case "latest":
      return t("settings.updates.latest");
    case "available":
      return t("settings.updates.available", { version: status.info.version });
    case "downloading":
      if (status.percent === 100)
        return t("settings.updates.installing", { version: status.info.version });
      return status.percent === null
        ? t("settings.updates.downloading", { version: status.info.version })
        : t("settings.updates.percent", { version: status.info.version, percent: status.percent });
    case "installing":
      return t("settings.updates.installing", { version: status.info.version });
  }
}
