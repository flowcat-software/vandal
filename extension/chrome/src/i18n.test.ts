/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import english from "../public/_locales/en/messages.json";
import chinese from "../public/_locales/zh_CN/messages.json";
import manifest from "../public/manifest.json";
import {
  LANGUAGES,
  formatMessage,
  getI18n,
  languageChoice,
  type MessageKey,
  type Translate,
} from "./i18n";
import { DEFAULTS } from "./settings";
import { hostError } from "./vandal";

type Message = Parameters<typeof formatMessage>[0];

function parameters({ message, placeholders = {} }: Message) {
  const names = [...message.matchAll(/\$(\w+)\$/g)].map((m) => m[1].toLowerCase()).sort();
  expect([...new Set(names)]).toEqual(Object.keys(placeholders).sort());
  expect(
    Object.values(placeholders)
      .map((p) => p.content)
      .sort(),
  ).toEqual(Object.keys(placeholders).map((_, i) => `$${i + 1}`));
  expect(message.replace(/\$(\$|\w+\$)/g, "")).not.toContain("$");
  return names.map((name) => {
    const { content } = placeholders[name];
    expect(content).toMatch(/^\$[1-9]$/);
    return [name, content];
  });
}

describe("extension messages", () => {
  it("registers every packaged locale with its browser language tag", () => {
    const dirs = readdirSync(new URL("../public/_locales/", import.meta.url), {
      withFileTypes: true,
    });
    const locales = dirs
      .filter((dir) => dir.isDirectory())
      .map((dir) => dir.name.replace("_", "-"));
    expect(locales.sort()).toEqual(Object.keys(LANGUAGES).sort());
    expect(english.languageTag.message).toBe("en");
    expect(chinese.languageTag.message).toBe("zh-CN");
  });

  it("keeps keys, substitutions and literal file-name tokens in sync", () => {
    expect(Object.keys(chinese).sort()).toEqual(Object.keys(english).sort());
    for (const key of Object.keys(english) as MessageKey[]) {
      const en = english[key];
      const zh = chinese[key];
      expect(en.message.trim(), key).not.toBe("");
      expect(zh.message.trim(), key).not.toBe("");
      expect(parameters(zh), key).toEqual(parameters(en));
      expect(zh.message.match(/\{\w+\}/g)?.sort(), key).toEqual(
        en.message.match(/\{\w+\}/g)?.sort(),
      );
    }
  });

  it("resolves the manifest, commands and page attributes against the catalog", () => {
    expect(manifest.default_locale).toBe("en");
    for (const { description } of [manifest, ...Object.values(manifest.commands)]) {
      const key = /^__MSG_(\w+)__$/.exec(description)?.[1];
      expect(english).toHaveProperty(key ?? "");
    }
    for (const page of ["popup", "options", "result"]) {
      const html = readFileSync(new URL(`../${page}.html`, import.meta.url), "utf8");
      for (const [, key] of html.matchAll(/data-i18n(?:-(?:title|aria-label|alt))?="([^"]+)"/g))
        expect(english, page).toHaveProperty(key);
    }
  });

  it("keeps substitution values literal even when they resemble another placeholder", () => {
    expect(formatMessage(chinese.connectedTo, ["$VERSION$", "1.2"])).toBe("已连接到 $VERSION$ 1.2");
    expect(formatMessage(english.savedTo, ["$1 $& $$"])).toBe("Saved to $1 $& $$");
  });

  it("defaults to the browser, honors the manual choice and falls back for missing messages", async () => {
    const load = vi.fn(async () => ({ json: async () => ({ capture: chinese.capture }) }));
    vi.stubGlobal("fetch", load);
    vi.stubGlobal("chrome", {
      i18n: { getMessage: (key: MessageKey) => english[key].message },
      runtime: { getURL: (path: string) => path },
    });
    try {
      expect((await getI18n(DEFAULTS.language)).t("capture")).toBe("Capture");
      expect(load).not.toHaveBeenCalled();
      const { lang, t } = await getI18n("zh-CN");
      expect(lang).toBe("zh-CN");
      expect(load).toHaveBeenCalledWith("_locales/zh_CN/messages.json");
      expect(t("capture")).toBe("截图");
      expect(t("copy")).toBe("Copy");
      expect(languageChoice("../unknown")).toBe("en");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("translates known native replies and preserves unexpected details", () => {
    const t: Translate = (key, ...args) => formatMessage(chinese[key], args);
    expect(hostError(english.devNotRunning.message, t)).toBe(chinese.devNotRunning.message);
    expect(hostError("couldn't start Vandal: E42", t)).toBe("无法启动 Vandal：E42");
    expect(hostError("OS error 42", t)).toBe("OS error 42");
  });
});
