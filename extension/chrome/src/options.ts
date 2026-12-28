// The options page (PLAN 3N). Every change is saved right away to
// chrome.storage.sync; the popup and result tab read it from there.

import { DEFAULT_TEMPLATE, renderName } from "./filename";
import { LANGUAGES, getI18n, languageChoice, translatePage } from "./i18n";
import {
  AFTER_CAPTURE,
  type AfterCapture,
  type Settings,
  getSettings,
  nextNumber,
  setSettings,
} from "./settings";

import { COMMAND_LABELS, getShortcuts, openShortcutSettings } from "./shortcuts";
import { hostError, vandalStatus } from "./vandal";

const TOKENS = ["{title}", "{domain}", "{yyyy}", "{MM}", "{dd}", "{HH}", "{mm}", "{ss}", "{nnn}"];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const language = $<HTMLSelectElement>("language");
const languageError = $("languageError");
const after = $<HTMLSelectElement>("afterCapture");
const saveAs = $<HTMLButtonElement>("saveAs");
const hideFixed = $<HTMLButtonElement>("hideFixed");
const closeAfterVandal = $<HTMLButtonElement>("closeAfterVandal");
const vandalHost = $<HTMLSelectElement>("vandalHost");
const template = $<HTMLInputElement>("template");
const reset = $<HTMLButtonElement>("resetTemplate");

const settings = await getSettings();
let { lang, t } = await getI18n(settings.language);
translatePage({ lang, t });
for (const [value, name] of Object.entries(LANGUAGES)) {
  const option = new Option(name, value);
  option.lang = value;
  language.add(option);
}
language.value = settings.language;
const number = await nextNumber();

// Fresh here: someone checking may have just installed Vandal.
const status = await vandalStatus(true);
function showAfter(selected: AfterCapture) {
  after.replaceChildren();
  for (const { value, label } of AFTER_CAPTURE) {
    if (value !== "vandal" || status.target || selected === "vandal")
      after.add(new Option(t(label), value));
  }
  after.value = selected;
}

function fill(s: Settings) {
  showAfter(s.afterCapture);
  saveAs.setAttribute("aria-checked", String(s.saveAs));
  hideFixed.setAttribute("aria-checked", String(s.hideFixed));
  closeAfterVandal.setAttribute("aria-checked", String(s.closeAfterVandal));
  template.value = s.template;
  preview();
}
fill(settings);

function preview() {
  const name = renderName(template.value, {
    date: new Date(),
    title: t("exampleTitle"),
    url: "https://example.com/",
    n: number,
  });
  $("preview").textContent = `${name}.png`;
  reset.hidden = template.value === DEFAULT_TEMPLATE;
}

/** Text fields save shortly after typing stops, not on every key. */
let saveTimer: number | undefined;
function saveSoon(changes: Partial<Settings>) {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void setSettings(changes), 300);
}

language.disabled = false;
language.addEventListener("change", async () => {
  const choice = languageChoice(language.value);
  languageError.hidden = true;
  try {
    await setSettings({ language: choice });
  } catch (e) {
    if (language.value !== choice) return;
    language.value = settings.language;
    languageError.textContent = t("languageSaveFailed", e instanceof Error ? e.message : String(e));
    languageError.hidden = false;
  }
});
after.addEventListener("change", () => {
  void setSettings({ afterCapture: after.value as AfterCapture });
});
/** A switch saves its setting on every flip. */
function bindSwitch(button: HTMLButtonElement, key: "saveAs" | "hideFixed" | "closeAfterVandal") {
  button.addEventListener("click", () => {
    const on = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(on));
    void setSettings({ [key]: on });
  });
}
bindSwitch(saveAs, "saveAs");
bindSwitch(hideFixed, "hideFixed");
bindSwitch(closeAfterVandal, "closeAfterVandal");

// Vandal: whether it answers, and which one when there are two.
function showVandal() {
  const { found, target } = status;
  const line = $("vandalStatus");
  const dot = document.createElement("i");
  dot.className = target ? "dot" : "dot off";
  const text = document.createElement("span");
  if (target) {
    text.append(t("connectedTo", target.name, target.version));
    const small = document.createElement("small");
    small.textContent = t("connectedHint");
    text.append(small);
  } else if (status.problem) {
    // Registered but refusing, e.g. a dev build that isn't running.
    text.append(hostError(status.problem, t));
  } else {
    text.append(t("notInstalled"));
    const small = document.createElement("small");
    small.textContent = t("notInstalledHint");
    text.append(small);
  }
  line.replaceChildren(dot, text);
  $("getVandal").hidden = target !== null || status.problem !== undefined;
  $("closeRow").hidden = target === null;
  $("hostRow").hidden = found.length < 2;
  vandalHost.replaceChildren(...found.map((f) => new Option(f.name, f.host)));
  if (target) vandalHost.value = target.host;
}
showVandal();
vandalHost.addEventListener("change", () => {
  const host = vandalHost.value as Settings["vandalHost"];
  void setSettings({ vandalHost: host });
  status.target = status.found.find((f) => f.host === host) ?? status.target;
  showVandal();
});
template.addEventListener("input", () => {
  preview();
  saveSoon({ template: template.value });
});
reset.addEventListener("click", () => {
  template.value = DEFAULT_TEMPLATE;
  preview();
  void setSettings({ template: DEFAULT_TEMPLATE });
  template.focus();
});

const tokens = $("tokens");
for (const token of TOKENS) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.textContent = token;
  chip.title = t("insertNamedToken", token);
  chip.addEventListener("click", () => {
    template.setRangeText(token, template.selectionStart ?? 0, template.selectionEnd ?? 0, "end");
    template.focus();
    template.dispatchEvent(new Event("input"));
  });
  tokens.append(chip);
}

// Sync language changes in place so the file name and its pending save survive.
async function changeLanguage(value: unknown) {
  const choice = languageChoice(value ?? "system");
  settings.language = choice;
  languageError.hidden = true;
  language.value = choice;
  const next = await getI18n(choice);
  if (language.value !== choice) return;
  ({ lang, t } = next);
  translatePage(next);
  showAfter(after.value as AfterCapture);
  showVandal();
  for (const chip of tokens.querySelectorAll("button"))
    chip.title = t("insertNamedToken", chip.textContent ?? "");
  preview();
  void showShortcuts();
}

chrome.storage.sync.onChanged.addListener((changes) => {
  if (changes.afterCapture) after.value = changes.afterCapture.newValue as AfterCapture;
  if (changes.language) void changeLanguage(changes.language.newValue);
});

// Keyboard shortcuts: refreshed when the page comes back into view, e.g.
// after changing them on the browser's page.
async function showShortcuts() {
  const shortcuts = await getShortcuts();
  const rows = Object.entries(COMMAND_LABELS).flatMap(([name, label]) => {
    const key = document.createElement("kbd");
    key.textContent = shortcuts[name] || t("notSet");
    key.classList.toggle("unset", !shortcuts[name]);
    const text = document.createElement("span");
    text.textContent = t(label);
    return [text, key];
  });
  $("keys").replaceChildren(...rows);
}
void showShortcuts();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void showShortcuts();
});
$("changeKeys").addEventListener("click", openShortcutSettings);

// Keep the clock in the preview current.
setInterval(preview, 1000);
