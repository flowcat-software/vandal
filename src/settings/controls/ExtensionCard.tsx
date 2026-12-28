import popup from "../../../assets/extension-popup.png";
import popupZhCN from "../../../assets/extension-popup.zh-CN.png";
import { commands } from "../../shared/ipc";
import { getLanguage, useTranslation } from "../i18n";
import type { ExtensionItem } from "../schema";
import type { ControlProps } from "./index";
import styles from "./controls.module.css";

/** Settings › About › Chrome Extension: what the extension does, and its store page (PLAN 3N.10). */
export function ExtensionCard({ id }: ControlProps<ExtensionItem>) {
  const t = useTranslation();
  const preview = getLanguage() === "zh-CN" ? popupZhCN : popup;
  return (
    <div id={id} className={styles.extension}>
      <div className={styles.extensionText}>
        <p>
          <strong>Vandal Screen Capture</strong> {t("settings.extension.description")}
        </p>
        <button
          type="button"
          className={`${styles.button} ${styles.primaryButton}`}
          onClick={() => void commands.openExtensionPage()}
        >
          {t("settings.extension.store")}
        </button>
      </div>
      <img className={styles.extensionShot} src={preview} alt={t("settings.extension.alt")} />
    </div>
  );
}
