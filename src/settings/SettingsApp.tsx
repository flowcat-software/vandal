import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { events, type Settings } from "../shared/ipc";
import { controls, type ControlProps } from "./controls";
import { GroupHeading } from "./GroupHeading";
import { SearchIcon } from "./icons";
import { useTranslation } from "./i18n";
import { groupId, searchSections, type Group, type Item, type Section } from "./schema";
import { createSearchIndex, createSections } from "./sections";
import { useSettingsStore } from "./store";
import { ToolIcon } from "../markup/toolIcons";
import styles from "./SettingsApp.module.css";

export function SettingsApp() {
  const t = useTranslation();
  const sections = useMemo(() => createSections(t), [t]);
  const settings = useSettingsStore((s) => s.settings);
  const error = useSettingsStore((s) => s.error);
  const clearError = useSettingsStore((s) => s.clearError);
  // Opened at a page (`settings.html#about`, e.g. from an update notification).
  const [activeId, setActiveId] = useState(() => pageFromHash(sections) ?? sections[0].id);
  const [query, setQuery] = useState("");
  const loaded = settings !== null;
  const mainRef = useRef<HTMLElement>(null);
  /** The group scrolled to, for the sidebar's highlight. */
  const [currentGroup, setCurrentGroup] = useState<string | null>(null);
  /** A group picked in the sidebar, scrolled to once its section is showing. */
  const [pendingGroup, setPendingGroup] = useState<string | null>(null);
  /** The group just picked stays highlighted until its scroll ends. */
  const pickedRef = useRef<string | null>(null);

  // Which group the page is at: the last one whose heading has reached the
  // top, or the last one when scrolled to the bottom.
  const trackGroup = useCallback(() => {
    const main = mainRef.current;
    if (!main || pickedRef.current) return;
    const groups = [...main.querySelectorAll<HTMLElement>("section[id]")];
    const top = main.getBoundingClientRect().top + GROUP_REACHED;
    const atBottom = main.scrollTop + main.clientHeight >= main.scrollHeight - 2;
    const reached = groups.filter((g) => g.getBoundingClientRect().top <= top);
    const current =
      atBottom && main.scrollTop > 0 ? groups[groups.length - 1] : reached[reached.length - 1];
    setCurrentGroup(current?.id ?? groups[0]?.id ?? null);
  }, []);

  // A new section starts at its top.
  useLayoutEffect(() => {
    pickedRef.current = null;
    if (mainRef.current) mainRef.current.scrollTop = 0;
    trackGroup();
    // `loaded`: the page (and its groups) first appears then.
  }, [activeId, loaded, trackGroup]);

  // A group picked in the sidebar scrolls into view.
  useLayoutEffect(() => {
    const main = mainRef.current;
    const target = pendingGroup && document.getElementById(pendingGroup);
    if (!main || !target) return;
    pickedRef.current = pendingGroup;
    setCurrentGroup(pendingGroup);
    main.addEventListener("scrollend", () => (pickedRef.current = null), { once: true });
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    setPendingGroup(null);
  }, [pendingGroup]);

  useEffect(() => {
    void useSettingsStore.getState().init();
  }, []);

  // Already open and asked for a page (PLAN 3P.4).
  useEffect(() => {
    const unlisten = events.settingsShowPage.listen(({ payload }) => {
      if (!sections.some((s) => s.id === payload)) return;
      setQuery("");
      setActiveId(payload);
    });
    return () => void unlisten.then((f) => f());
  }, [sections]);

  // The window starts hidden; show it once there's something to show.
  useEffect(() => {
    if (!loaded) return;
    const win = getCurrentWindow();
    void win.show().then(() => win.setFocus());
  }, [loaded]);

  if (!settings) return null;

  const q = query.trim();
  const active = sections.find((s) => s.id === activeId) ?? sections[0];

  return (
    <div className={styles.app}>
      <nav className={styles.nav}>
        <label className={styles.search}>
          <SearchIcon />
          <input
            type="search"
            placeholder={t("settings.search.placeholder")}
            aria-label={t("settings.search.placeholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && !e.nativeEvent.isComposing && setQuery("")}
          />
        </label>
        <ul className={styles.navList}>
          {sections.map((section) => {
            const open = !q && section.id === active.id;
            const groups = open ? shownGroups(section, settings) : [];
            return (
              <li key={section.id}>
                <button
                  type="button"
                  className={styles.navItem}
                  aria-current={open ? "page" : undefined}
                  onClick={() => {
                    setActiveId(section.id);
                    setQuery("");
                    if (open) mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <section.icon />
                  {section.title}
                </button>
                {/* The open section's groups, as links to scroll to (PLAN 3D.9). A
                    page without titled groups (Updates, About) gets no list, or
                    its margin would push the next page down. */}
                {groups.length > 0 && (
                  <ul className={styles.subList}>
                    {groups.map((group) => {
                      const id = groupId(section, group);
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            className={styles.subItem}
                            aria-current={id === currentGroup ? "location" : undefined}
                            onClick={() => setPendingGroup(id)}
                          >
                            {group.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <main ref={mainRef} className={styles.main} onScroll={trackGroup}>
        {error && (
          <div className={styles.error} role="alert">
            <span>{error}</span>
            <button type="button" onClick={clearError}>
              {t("settings.dismiss")}
            </button>
          </div>
        )}
        {q ? (
          <SearchResults sections={sections} query={q} settings={settings} />
        ) : (
          <SectionPage section={active} settings={settings} />
        )}
      </main>
    </div>
  );
}

function SectionPage({ section, settings }: { section: Section; settings: Settings }) {
  return (
    <>
      <h1 className={styles.title}>{section.title}</h1>
      {section.description && <p className={styles.sectionDescription}>{section.description}</p>}
      {section.groups.map((group) => (
        <GroupCard
          key={group.id}
          id={group.title ? groupId(section, group) : undefined}
          group={group}
          name={group.title ?? section.title}
          settings={settings}
        />
      ))}
    </>
  );
}

/** Px below the top of the page at which a group's heading counts as reached. */
const GROUP_REACHED = 40;

/** The groups the sidebar lists: titled, with something showing. */
function shownGroups(section: Section, settings: Settings): Group[] {
  return section.groups.filter(
    (g) => g.title && g.items.some((item) => item.visible?.(settings) ?? true),
  );
}

function SearchResults({
  sections,
  query,
  settings,
}: {
  sections: Section[];
  query: string;
  settings: Settings;
}) {
  const t = useTranslation();
  const index = useMemo(() => createSearchIndex(), []);
  const results = searchSections(sections, index, query, settings);

  return (
    <>
      <h1 className={styles.title}>{t("settings.search.title")}</h1>
      {results.length === 0 && (
        <p className={styles.empty}>{t("settings.search.empty", { query })}</p>
      )}
      {results.map(({ section, items }) => (
        <GroupCard
          key={section.id}
          group={{ id: section.id, title: section.title, items }}
          settings={settings}
          resettable={false}
        />
      ))}
    </>
  );
}

function GroupCard({
  id,
  group,
  settings,
  name = group.title ?? "",
  resettable = true,
}: {
  /** For the sidebar's links to this group. */
  id?: string;
  group: Group;
  settings: Settings;
  /** What its Reset calls it: its title, or its page's. */
  name?: string;
  /** Its heading has a Reset while it differs from the defaults (not search results'). */
  resettable?: boolean;
}) {
  const items = group.items.filter((item) => item.visible?.(settings) ?? true);
  if (items.length === 0) return null;
  return (
    <section id={id} className={styles.group}>
      <GroupHeading group={group} name={name} resettable={resettable} />
      {group.description && <p className={styles.groupDescription}>{group.description}</p>}
      <div className={styles.card}>
        {items.map((item) => (
          <Row key={item.id} item={item} settings={settings} />
        ))}
      </div>
    </section>
  );
}

function Row({ item, settings }: { item: Item; settings: Settings }) {
  const def = controls[item.kind];
  const Control = def.component as ComponentType<ControlProps<Item>>;
  const disabled = item.disabled?.(settings) ?? false;
  const id = `setting-${item.id}`;
  // A control that is its own content (the About card): no label column.
  if (def.layout === "bare")
    return (
      <div className={styles.rowStacked}>
        <Control item={item} id={id} disabled={disabled} />
      </div>
    );
  return (
    <div
      className={def.layout === "stacked" ? styles.rowStacked : styles.row}
      data-disabled={disabled || undefined}
    >
      <div className={styles.rowText}>
        <label htmlFor={id} className={styles.label}>
          {item.kind === "toolStyle" && <ToolIcon tool={item.tool} className={styles.labelIcon} />}
          {item.label}
        </label>
        {item.description && <p className={styles.description}>{item.description}</p>}
      </div>
      <div className={styles.control}>
        <Control item={item} id={id} disabled={disabled} />
      </div>
    </div>
  );
}

function pageFromHash(sections: Section[]): string | undefined {
  const id = window.location.hash.slice(1);
  return sections.some((s) => s.id === id) ? id : undefined;
}
