// Writes the third-party notices page (PLAN 4B) that installer builds ship beside
// vandal.exe (tauri.licenses.conf.json) and Settings › About opens. Run from the
// repo root by the release workflow and build:local:
//
//   node scripts/licenses.mjs [out.html] [version]
//
// out.html defaults to src-tauri/target/licenses/licenses.html (where
// tauri.licenses.conf.json picks it up), version to package.json's.
//
// Rust crates come from cargo-about (src-tauri/about.toml lists the licenses we
// accept), downloaded once into node_modules/.cache and checked by hash, so
// nobody installs it by hand. npm packages are the production dependencies.

import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import {
  CARGO_ABOUT,
  crateNotices,
  mergeNotices,
  npmLicenseFile,
  npmNotices,
  renderNotices,
} from "./licensesLib.mjs";

const out = process.argv[2] ?? "src-tauri/target/licenses/licenses.html";
const cacheDir = `node_modules/.cache/cargo-about-${CARGO_ABOUT.version}`;
const exe = join(cacheDir, CARGO_ABOUT.asset.replace(/\.tar\.gz$/, ""), "cargo-about.exe");

function fail(message) {
  console.error(`licenses: ${message}`);
  process.exit(1);
}

async function cargoAbout() {
  if (existsSync(exe)) return exe;
  const url = `https://github.com/EmbarkStudios/cargo-about/releases/download/${CARGO_ABOUT.version}/${CARGO_ABOUT.asset}`;
  console.log(`licenses: downloading cargo-about ${CARGO_ABOUT.version}`);
  const response = await fetch(url);
  if (!response.ok) fail(`couldn't download ${url}: HTTP ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const hash = createHash("sha256").update(archive).digest("hex");
  if (hash !== CARGO_ABOUT.sha256)
    fail(`${CARGO_ABOUT.asset} has hash ${hash}, expected ${CARGO_ABOUT.sha256}`);
  rmSync(cacheDir, { recursive: true, force: true });
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, CARGO_ABOUT.asset);
  writeFileSync(file, archive);
  // Windows 10+ ships bsdtar as tar.exe.
  execSync(`tar -xzf "${CARGO_ABOUT.asset}"`, { cwd: cacheDir, stdio: "inherit" });
  rmSync(file);
  if (!existsSync(exe)) fail(`cargo-about.exe not found in ${CARGO_ABOUT.asset}`);
  return exe;
}

function crates(tool) {
  // To a file: cargo-about refuses to write to stdout under PowerShell.
  const json = join(dirname(out), "cargo-about.json");
  mkdirSync(dirname(out), { recursive: true });
  execSync(
    `"${tool}" generate --format json -m src-tauri/Cargo.toml -c src-tauri/about.toml -o "${json}"`,
    { stdio: ["ignore", "inherit", "inherit"] },
  );
  const about = JSON.parse(readFileSync(json, "utf8"));
  rmSync(json);
  return crateNotices(about);
}

function npmPackages() {
  // One command string: npm is npm.cmd on Windows, which needs a shell.
  const dirs = execSync("npm ls --omit=dev --all --parseable", { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  return dirs.map((dir) => {
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const { id, file } = npmLicenseFile(pkg.license, readdirSync(dir));
    return {
      name: pkg.name,
      version: pkg.version,
      id,
      text: file && readFileSync(join(dir, file), "utf8"),
    };
  });
}

const version = process.argv[3] ?? JSON.parse(readFileSync("package.json", "utf8")).version;
const notices = mergeNotices(crates(await cargoAbout()), npmNotices(npmPackages()));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, renderNotices({ version, notices }));
const packages = new Set(notices.flatMap((n) => n.packages)).size;
console.log(`licenses: ${packages} packages, ${notices.length} license texts -> ${out}`);
