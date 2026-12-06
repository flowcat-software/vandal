import { describe, expect, it } from "vitest";
import {
  crateNotices,
  mergeNotices,
  npmLicenseFile,
  npmNotices,
  renderNotices,
} from "./licensesLib.mjs";

const crate = (name, version) => ({ crate: { name, version } });

describe("crateNotices", () => {
  it("lists the crates under each license text and leaves Vandal out", () => {
    const about = {
      licenses: [
        {
          id: "MIT",
          name: "MIT License",
          text: "MIT text",
          used_by: [crate("serde", "1.0.0"), crate("vandal", "1.0.0")],
        },
        {
          id: "GPL-3.0-or-later",
          name: "GPL",
          text: "GPL text",
          used_by: [crate("vandal", "1.0.0")],
        },
      ],
    };
    expect(crateNotices(about)).toEqual([
      { id: "MIT", name: "MIT License", text: "MIT text", packages: ["serde 1.0.0"] },
    ]);
  });
});

describe("npmLicenseFile", () => {
  it("ships a dual-licensed package under MIT, from its MIT file", () => {
    const files = ["LICENSE-APACHE-2.0", "LICENSE-MIT", "LICENSE.spdx", "package.json"];
    expect(npmLicenseFile("Apache-2.0 OR MIT", files)).toEqual({ id: "MIT", file: "LICENSE-MIT" });
  });

  it("takes the plain LICENSE file otherwise", () => {
    expect(npmLicenseFile("MIT", ["index.js", "LICENSE", "README.md"])).toEqual({
      id: "MIT",
      file: "LICENSE",
    });
    expect(npmLicenseFile("ISC", ["licence.txt"])).toEqual({ id: "ISC", file: "licence.txt" });
  });

  it("reports a missing license file", () => {
    expect(npmLicenseFile("MIT", ["index.js"])).toEqual({ id: "MIT", file: null });
  });
});

describe("npmNotices", () => {
  it("groups identical texts and skips type-only packages and Vandal", () => {
    const notices = npmNotices([
      { name: "react", version: "19.0.0", id: "MIT", text: "Copyright Meta\r\nMIT  " },
      { name: "react-dom", version: "19.0.0", id: "MIT", text: "Copyright Meta\nMIT" },
      { name: "@types/react", version: "19.0.0", id: "MIT", text: "Copyright Microsoft" },
      { name: "vandal", version: "1.0.0", id: "GPL-3.0-or-later", text: "GPL" },
    ]);
    expect(notices).toEqual([
      {
        id: "MIT",
        name: "MIT License",
        text: "Copyright Meta\r\nMIT  ",
        packages: ["react 19.0.0", "react-dom 19.0.0"],
      },
    ]);
  });

  it("fails on a shipped package without a license file", () => {
    expect(() => npmNotices([{ name: "konva", version: "10.0.0", id: "MIT", text: null }])).toThrow(
      "konva 10.0.0 has no license file",
    );
  });
});

describe("mergeNotices", () => {
  it("merges the same license text from crates and npm, sorted", () => {
    const merged = mergeNotices(
      [{ id: "MIT", name: "MIT License", text: "Same", packages: ["zeta 1.0", "alpha 2.0"] }],
      [
        { id: "MIT", name: "MIT", text: "Same\n", packages: ["react 19.0.0", "alpha 2.0"] },
        { id: "Apache-2.0", name: "Apache", text: "Apache", packages: ["ring 0.17"] },
      ],
    );
    expect(merged).toEqual([
      { id: "Apache-2.0", name: "Apache", text: "Apache", packages: ["ring 0.17"] },
      {
        id: "MIT",
        name: "MIT License",
        text: "Same",
        packages: ["alpha 2.0", "react 19.0.0", "zeta 1.0"],
      },
    ]);
  });
});

describe("renderNotices", () => {
  it("escapes license texts and names the version, source and package count", () => {
    const html = renderNotices({
      version: "1.0.0",
      notices: [
        { id: "MIT", name: "MIT License", text: "Copyright <Jane & Co>", packages: ["a 1", "b 2"] },
      ],
    });
    expect(html).toContain("<title>Vandal 1.0.0: open-source licenses</title>");
    expect(html).toContain("Copyright &lt;Jane &amp; Co&gt;");
    expect(html).toContain('href="https://github.com/flowcat-software/vandal"');
    expect(html).toContain("built with 2 open-source packages");
    expect(html).not.toContain("<Jane");
  });
});
