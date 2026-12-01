import * as asciidoctor from "@asciidoctor/core";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";

import {
  mavenSitePagePath,
  readMavenSiteNavigation,
} from "../../docs/maven-site.ts";
import { renderProject } from "../../docs/renderer.ts";
import {
  docsProject,
  fixtureDocsProject,
  temporaryDirectory,
  writeTextFile,
} from "../support/temp-project.ts";

describe("mavenSitePagePath", () => {
  test("accepts relative pages inside the site, normalized", () => {
    assert.equal(mavenSitePagePath("index.html"), "index.html");
    assert.equal(mavenSitePagePath("examples/run.html"), "examples/run.html");
    assert.equal(mavenSitePagePath("./examples/run.html"), "examples/run.html");
    assert.equal(mavenSitePagePath("examples/../package.html"), "package.html");
  });

  test("rejects paths that are absolute, use backslashes or leave the site", () => {
    for (const href of [
      "",
      ".",
      "/index.html",
      "C:/site/index.html",
      "examples\\run.html",
      "../index.html",
      "examples/../../index.html",
      "index.html?x=1",
      "index.html#top",
    ]) {
      assert.equal(mavenSitePagePath(href), undefined, href);
    }
  });
});

describe("readMavenSiteNavigation", () => {
  async function writeSite(
    t: Parameters<typeof temporaryDirectory>[0],
    items: string[],
  ): Promise<{ root: string; descriptor: string }> {
    const root = await temporaryDirectory(t, "micronaut-web-maven-site-");
    const descriptor = path.join(root, "plugin", "src", "site", "site.xml");
    await writeTextFile(descriptor, [
      "<project><body>",
      '<menu name="Overview">',
      ...items,
      "</menu>",
      "</body></project>",
    ]);
    await writeTextFile(
      path.join(root, "plugin", "src", "site", "asciidoc", "index.adoc"),
      ["= Index"],
    );
    await writeTextFile(path.join(root, "plugin", "src", "outside.adoc"), [
      "= Outside",
    ]);
    return { root, descriptor };
  }

  test("skips items whose href leaves the asciidoc directory, and warns", async (t) => {
    const { descriptor } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
      '<item name="Escaping" href="../outside.html"/>',
      '<item name="Absolute" href="/outside.html"/>',
      '<item name="Backslash" href="..\\outside.html"/>',
    ]);
    const warnings: string[] = [];
    t.mock.method(console, "warn", (message: string) => {
      warnings.push(message);
    });

    const menus = await readMavenSiteNavigation(descriptor);

    assert.deepEqual(menus, [
      {
        title: "Overview",
        pages: [
          {
            title: "Introduction",
            href: "index.html",
            sourceFile: "index.adoc",
          },
        ],
      },
    ]);
    assert.equal(warnings.length, 3);
    assert.ok(warnings.every((warning) => /not a path inside/.test(warning)));
  });

  test("fails a strict render on an href that leaves the asciidoc directory", async (t) => {
    const { descriptor } = await writeSite(t, [
      '<item name="Escaping" href="../outside.html"/>',
    ]);
    await assert.rejects(
      readMavenSiteNavigation(descriptor, { strict: true }),
      /not a path inside the site/,
    );
  });

  test("does not follow a source that links outside the asciidoc directory", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Linked" href="linked.html"/>',
    ]);
    await fs.symlink(
      path.join(root, "plugin", "src", "outside.adoc"),
      path.join(root, "plugin", "src", "site", "asciidoc", "linked.adoc"),
    );
    t.mock.method(console, "warn", () => {});

    await assert.rejects(
      readMavenSiteNavigation(descriptor, { strict: true }),
      /resolves outside/,
    );
    // Lenient renders drop the page, leaving no menu to render at all.
    await assert.rejects(
      readMavenSiteNavigation(descriptor),
      /No navigation menus/,
    );
  });
});

describe("Maven site rendering", () => {
  test("refuses includes that reach above the synced source tree", async (t) => {
    const docsDirectory = await temporaryDirectory(
      t,
      "micronaut-web-maven-site-include-",
    );
    const repository = path.join(
      docsDirectory,
      "repos",
      fixtureDocsProject.repositoryName,
    );
    const docsSourceFile = "plugin/src/site/site.xml";
    await writeTextFile(path.join(repository, docsSourceFile), [
      '<project><body><menu name="Overview">',
      '<item name="Introduction" href="index.html"/>',
      "</menu></body></project>",
    ]);
    await writeTextFile(path.join(docsDirectory, "elsewhere.adoc"), [
      "Text from elsewhere.",
    ]);
    await writeTextFile(
      path.join(repository, "plugin", "src", "site", "asciidoc", "index.adoc"),
      // Relative to the repository checkout, this names a file beside it.
      ["= Index", "", "include::../../elsewhere.adoc[]", "", "Own text."],
    );

    const html = await renderProject(
      asciidoctor,
      docsDirectory,
      { ...docsProject(fixtureDocsProject), docsSourceFile },
      "",
    );

    assert.match(html, /Own text\./);
    assert.doesNotMatch(html, /Text from elsewhere/);
  });
});
