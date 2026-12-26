import { describe, expect, it } from "vitest";
import type { Settings } from "../shared/ipc";
import { groupDiffers, resetGroup } from "./groupReset";
import { tEnglish, translator } from "./i18n";
import { groupId, searchSections, type Section } from "./schema";
import { createSearchIndex, createSections } from "./sections";

const english = createSections(tEnglish);
const chinese = createSections(translator("zh-CN"));
const index = createSearchIndex();

function find(query: string, logging = true, sections = chinese) {
  const settings = { debugging: { logging } } as Settings;
  return searchSections(sections, index, query, settings).flatMap(({ items }) =>
    items.map((item) => item.id),
  );
}

describe("localized settings", () => {
  it("uses the same unique navigation targets in both languages", () => {
    const targets = (sections: Section[]) =>
      sections.flatMap((section) =>
        section.groups.filter((group) => group.title).map((group) => groupId(section, group)),
      );
    const en = targets(english);
    expect(targets(chinese)).toEqual(en);
    expect(new Set(en).size).toBe(en.length);
    expect(en).toContain("group-general-appearance");
    expect(en).toContain("group-markup-per-tool-styles");
    expect(english[0].groups[0].title).not.toBe(chinese[0].groups[0].title);
  });

  it("keeps unique item ids, paths, option values and key combinations stable", () => {
    const entries = (sections: Section[]) =>
      sections.flatMap(({ groups }) =>
        groups.flatMap(({ items }) =>
          items.map((item) => ({
            id: item.id,
            path: "path" in item ? item.path : undefined,
            values: item.kind === "choice" ? item.options.map((o) => o.value) : undefined,
            shortcut: item.kind === "shortcut" ? item.shortcut : undefined,
            keys: item.kind === "keyList" ? item.entries.map((entry) => entry.keys) : undefined,
          })),
        ),
      );
    const en = entries(english);
    expect(entries(chinese)).toEqual(en);
    expect(new Set(en.map((item) => item.id)).size).toBe(en.length);
  });

  it("keeps language values and paths independent of labels", () => {
    for (const sections of [english, chinese]) {
      const language = sections[0].groups[0].items.find((i) => i.id === "language");
      expect(language).toMatchObject({
        kind: "choice",
        path: "appearance.language",
        options: [{ value: "system" }, { value: "en" }, { value: "zh-CN" }],
      });
    }
  });

  it("restores the system language on an Appearance reset without touching other groups", () => {
    const defaults = { appearance: { language: "system" } } as Settings;
    const changed = {
      appearance: { language: "zh-CN" },
      startup: { launchOnLogin: true },
    } as Settings;
    const appearance = chinese[0].groups[0];
    expect(groupDiffers(appearance, changed, defaults)).toBe(true);
    const result = resetGroup(appearance, changed, defaults);
    expect(result.appearance.language).toBe("system");
    expect(result.startup).toEqual(changed.startup);
    expect(groupDiffers(english[0].groups[0], result, defaults)).toBe(false);
  });

  it("matches names, group headings, descriptions, options and keywords in either language", () => {
    expect(find("界面语言")).toContain("language");
    expect(find("界面语言", true, english)).toEqual(find("界面语言"));
    expect(find("{yyyy}")).toContain("filename-template");
    expect(find("常规   深色")).toContain("theme");
    expect(find("按住 Ctrl")).toContain("editor-drawing-tools-select");
    expect(find("取色器 剪贴板")).toContain("color-picker-format");
    expect(find("启动 AUTOSTART")).toContain("launch-on-login");
    expect(find("Follow Windows")).toContain("theme");
    expect(find("Ctrl+D 创建副本")).toContain("keys-markup");
    expect(find("Ctrl+D duplicate")).toContain("keys-markup");
    expect(find("Ctrl+滚轮")).toContain("keys-editor");
    expect(find("Shift+拖动")).toContain("keys-quick-edit");
    expect(find("没有这样的设置")).toEqual([]);
  });

  it("does not match a hidden row by its translated or English text", () => {
    expect(find("崩溃报告", true)).toContain("logs");
    expect(find("崩溃报告", false)).not.toContain("logs");
    expect(find("crash reports", false)).not.toContain("logs");
  });
});
