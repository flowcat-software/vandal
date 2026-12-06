// Pure helpers for scripts/licenses.mjs (PLAN 4B): the third-party notices page
// installed beside vandal.exe and opened from Settings › About. No file, process
// or network access here, so everything is unit-tested (licensesLib.test.mjs).

/** The cargo-about release the notices are generated with, checked by hash. */
export const CARGO_ABOUT = {
  version: "0.9.3",
  asset: "cargo-about-0.9.3-x86_64-pc-windows-msvc.tar.gz",
  sha256: "9e2942533ef1c592c4a70bdb384cae1550a3f5fc9ae40379b6662e3d2f16fe02",
};

export const SOURCE_URL = "https://github.com/flowcat-software/vandal";

/** Headings for npm packages' licenses, as cargo-about names them for crates. */
const LICENSE_NAMES = {
  MIT: "MIT License",
  "Apache-2.0": "Apache License 2.0",
  ISC: "ISC License",
  "BSD-2-Clause": 'BSD 2-Clause "Simplified" License',
  "BSD-3-Clause": 'BSD 3-Clause "New" or "Revised" License',
  "0BSD": "BSD Zero Clause License",
};

/** Vandal itself, in both package lists. */
const OWN_PACKAGE = "vandal";

/** Line endings and trailing spaces don't make two license texts different. */
function normalize(text) {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

/**
 * Notices from cargo-about's `--format json` output: one entry per distinct
 * license text, with the crates under it ("name version"). Vandal is left out.
 */
export function crateNotices(about) {
  const notices = [];
  for (const license of about.licenses) {
    const packages = license.used_by
      .map(({ crate }) => crate)
      .filter((crate) => crate.name !== OWN_PACKAGE)
      .map((crate) => `${crate.name} ${crate.version}`);
    if (packages.length)
      notices.push({ id: license.id, name: license.name, text: license.text, packages });
  }
  return notices;
}

/** The SPDX ids an npm `license` field allows: "(Apache-2.0 OR MIT)" → both. */
function licenseIds(expression) {
  return (expression ?? "")
    .replace(/[()]/g, " ")
    .split(/\s+(?:OR|AND)\s+|\s+/)
    .filter(Boolean);
}

/**
 * Which of a package's files holds the license we ship it under. A package
 * offering a choice ships under MIT when MIT is one of them (as cargo-about
 * prefers for crates), so its LICENSE-MIT wins; otherwise the first LICENSE,
 * LICENCE or COPYING file. Returns `{ id, file }`, `file` null if there's none.
 */
export function npmLicenseFile(license, files) {
  const ids = licenseIds(license);
  const id = ids.includes("MIT") ? "MIT" : (ids[0] ?? "UNKNOWN");
  const candidates = files.filter((f) => /^(licen[cs]e|copying)/i.test(f));
  const specific = candidates.find((f) => f.toUpperCase().includes(id.toUpperCase()));
  const general = candidates.find((f) => !/\.spdx$/i.test(f) && !/-(apache|mit|bsd)/i.test(f));
  return { id, file: specific ?? general ?? candidates[0] ?? null };
}

/**
 * Notices for npm packages: `packages` is `[{ name, version, id, text }]` for
 * the production dependencies. Type-only packages (@types/*) never reach the
 * app and Vandal is left out. Packages with the same license text share one entry.
 */
export function npmNotices(packages) {
  const byText = new Map();
  for (const pkg of packages) {
    if (pkg.name === OWN_PACKAGE || pkg.name.startsWith("@types/")) continue;
    if (!pkg.text) throw new Error(`${pkg.name} ${pkg.version} has no license file`);
    const key = `${pkg.id}\n${normalize(pkg.text)}`;
    const name = LICENSE_NAMES[pkg.id] ?? pkg.id;
    const entry = byText.get(key) ?? { id: pkg.id, name, text: pkg.text, packages: [] };
    entry.packages.push(`${pkg.name} ${pkg.version}`);
    byText.set(key, entry);
  }
  return [...byText.values()];
}

/**
 * Merges notices with the same license and text (a crate and an npm package
 * both under the same MIT notice), sorts each one's packages, and orders the
 * notices by license, then by first package.
 */
export function mergeNotices(...lists) {
  const byText = new Map();
  for (const notice of lists.flat()) {
    const key = `${notice.id}\n${normalize(notice.text)}`;
    const entry = byText.get(key);
    if (entry) entry.packages.push(...notice.packages);
    else byText.set(key, { ...notice, packages: [...notice.packages] });
  }
  const sorted = [...byText.values()];
  for (const notice of sorted) {
    notice.packages = [...new Set(notice.packages)].sort((a, b) => a.localeCompare(b));
  }
  return sorted.sort(
    (a, b) => a.id.localeCompare(b.id) || a.packages[0].localeCompare(b.packages[0]),
  );
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The notices page: a standalone HTML file, readable offline, light or dark. */
export function renderNotices({ version, notices }) {
  const count = new Set(notices.flatMap((n) => n.packages)).size;
  const sections = notices
    .map(
      (n) => `<section>
<h2>${escapeHtml(n.name)}</h2>
<p class="used-by">${n.packages.map(escapeHtml).join(", ")}</p>
<pre>${escapeHtml(normalize(n.text))}</pre>
</section>`,
    )
    .join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vandal ${escapeHtml(version)}: open-source licenses</title>
<style>
:root { color-scheme: light dark; }
body { font: 15px/1.5 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; max-width: 860px; margin: 0 auto; padding: 32px 24px 64px; }
h1 { font-size: 24px; margin: 0 0 8px; }
h2 { font-size: 17px; margin: 32px 0 4px; }
a { color: #1e88e5; }
.used-by { margin: 0 0 8px; opacity: 0.8; }
pre { white-space: pre-wrap; font: 12.5px/1.45 Consolas, monospace; padding: 12px 14px; border-radius: 6px; background: rgba(127, 127, 127, 0.12); }
</style>
</head>
<body>
<h1>Open-source licenses</h1>
<p>Vandal ${escapeHtml(version)} is free software under the GNU General Public License v3.0 or later.
Its source code and license are at <a href="${SOURCE_URL}">${SOURCE_URL.replace("https://", "")}</a>.</p>
<p>Vandal is built with ${count} open-source packages, used under the licenses below.</p>
${sections}
</body>
</html>
`;
}
