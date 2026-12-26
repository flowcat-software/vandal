// Pages no extension may capture: the browser's own pages and the extension
// stores. The popup disables its actions there with this reason (PLAN 3N).

import type { MessageKey } from "./i18n";

const OWN_PAGES = /^(chrome|edge|about|devtools|view-source|chrome-extension|chrome-search):/i;
const STORES = [
  /^https:\/\/chromewebstore\.google\.com\//i,
  /^https:\/\/chrome\.google\.com\/webstore/i,
  /^https:\/\/microsoftedge\.microsoft\.com\/addons/i,
];

/** Why this page can't be captured, or null if it can. */
export function blockedReason(url: string | undefined): MessageKey | null {
  if (!url) return "captureBlocked";
  if (OWN_PAGES.test(url)) return "browserPageBlocked";
  if (STORES.some((store) => store.test(url))) return "storePageBlocked";
  return null;
}
