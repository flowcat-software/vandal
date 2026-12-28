// Settings is a separate Vite entry. Don't ship its search keywords and
// descriptions to every capture overlay.
import { createTranslations } from "../shared/i18n";
import en from "../shared/locales/en";
import zhCN from "../shared/locales/zh-CN";
import settingsEn from "../shared/locales/settings.en";
import settingsZhCN from "../shared/locales/settings.zh-CN";

export { getLanguage, type Language } from "../shared/i18n";

export const { t, tEnglish, useTranslation, translator } = createTranslations({
  en: { ...en, ...settingsEn },
  "zh-CN": { ...zhCN, ...settingsZhCN },
});
export type Translate = typeof t;
export type MessageKey = Parameters<Translate>[0];
