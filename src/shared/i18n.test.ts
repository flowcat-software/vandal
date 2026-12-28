import { afterEach, describe, expect, it, vi } from "vitest";
import { dashStyleLabel, DEFAULT_DASH_STYLES } from "../markup/dashStyles";
import { DEFAULT_HEAD_STYLES, headStyleLabel } from "../markup/headStyles";
import { parseHint, withShortcuts } from "../markup/hints";
import { DEFAULT_SHORTCUTS } from "../markup/shortcuts";
import { applyLanguage, createTranslations, t, translator } from "./i18n";
import en from "./locales/en";
import zhCN from "./locales/zh-CN";
import hintsEn from "./locales/hints.en";
import hintsZhCN from "./locales/hints.zh-CN";
import settingsEn from "./locales/settings.en";
import settingsZhCN from "./locales/settings.zh-CN";

function checkMessages(
  english: Record<string, string>,
  chinese: Record<string, string>,
  hints = false,
) {
  expect(Object.keys(chinese).sort()).toEqual(Object.keys(english).sort());
  const fields = (text: string) => (text.match(/\{\w+\??\}/g) ?? []).sort();
  const caps = (text: string) => parseHint(text).flatMap((p) => ("keys" in p ? [p.keys] : []));
  for (const [key, source] of Object.entries(english)) {
    const target = chinese[key];
    expect(source.trim(), key).not.toBe("");
    expect(target.trim(), key).not.toBe("");
    expect(fields(target), key).toEqual(fields(source));
    if (hints) expect(caps(target), key).toEqual(caps(source));
  }
}

describe("desktop language resources", () => {
  it("keeps keys and named fields, including repetitions and file name tokens", () => {
    checkMessages(en, zhCN);
    checkMessages(settingsEn, settingsZhCN);
    // Settings imports the shared catalog too. Never silently shadow a message.
    expect(Object.keys(settingsEn).filter((key) => key in en)).toEqual([]);
  });

  it("preserves key caps and optional shortcut sections", () => {
    const { control, drag, ...other } = hintsEn;
    const { control: controlsZh, drag: dragsZh, ...otherZh } = hintsZhCN;
    checkMessages(control, controlsZh, true);
    checkMessages(drag, dragsZh, true);
    checkMessages(other, otherZh, true);
    const keys = { ...DEFAULT_SHORTCUTS, crop: null, resize: "Ctrl+K", swapColors: null };
    const idle = withShortcuts(otherZh.idle, keys);
    expect(idle).toContain("[Ctrl+K] 调整大小");
    expect(idle).not.toContain("裁剪");
    expect(withShortcuts(controlsZh["chip.fill"], keys)).not.toContain("交换颜色");
  });
});

describe("language selection", () => {
  afterEach(() => {
    applyLanguage("en");
    vi.unstubAllGlobals();
  });

  it("uses the language supplied before first paint and can return to the Windows language", async () => {
    vi.stubGlobal("window", { __VANDAL_LANGUAGE__: "en", __VANDAL_SYSTEM_LANGUAGE__: "zh-CN" });
    vi.resetModules();
    const page = await import("./i18n");
    expect(page.t("common.save")).toBe("Save");
    page.applyLanguage("system");
    expect(page.t("common.save")).toBe("保存");
  });

  it("falls back to English without Windows and reads changes at call time", () => {
    applyLanguage("zh-CN");
    expect(t("common.copy")).toBe("复制");
    applyLanguage();
    expect(t("common.copy")).toBe("Copy");
  });

  it("interpolates once, even when a value looks like a placeholder or replacement pattern", () => {
    const sample = { msg: "{x} {y} {x} {yyyy}" };
    const { t } = createTranslations({ en: sample, "zh-CN": sample });
    expect(t("msg", { x: "$&{y}", y: 0 })).toBe("$&{y} 0 $&{y} {yyyy}");
  });

  it("translates the display names of built-in styles without rewriting user data", () => {
    const zh = translator("zh-CN");
    const dash = DEFAULT_DASH_STYLES[0];
    expect(dashStyleLabel(dash, zh)).toBe("虚线");
    expect(dash.label).toBe("Dashed");
    expect(dashStyleLabel({ ...dash, label: "Style 007" }, zh)).toBe("Style 007");
    expect(headStyleLabel({ ...DEFAULT_HEAD_STYLES[0], label: "Style 2026" }, zh)).toBe(
      "Style 2026",
    );
    const custom = { ...DEFAULT_HEAD_STYLES[0], label: "My Arrow {n}" };
    expect(headStyleLabel(custom, zh)).toBe(custom.label);
    expect(headStyleLabel(DEFAULT_HEAD_STYLES[0], zh)).toBe("常规实心");
    expect(DEFAULT_HEAD_STYLES[0].label).toBe("Regular Filled");
  });
});
