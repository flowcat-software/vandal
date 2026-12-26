// Settings is a separate Vite entry. Don't ship its search keywords and
// descriptions to every capture overlay.
import { createTranslations } from "../shared/i18n";
import en from "../shared/locales/en";
import settingsEn from "../shared/locales/settings.en";

export { getLanguage, type Language } from "../shared/i18n";

export const { t, tEnglish, useTranslation, translator } = createTranslations({
  en: { ...en, ...settingsEn },
});
export type Translate = typeof t;
export type MessageKey = Parameters<Translate>[0];
