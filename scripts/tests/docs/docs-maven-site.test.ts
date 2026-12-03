import * as asciidoctor from "@asciidoctor/core";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";

import {
  anchorMavenSiteIncludes,
  fragmentIds,
  isInside,
  mavenSitePagePath,
  readMavenSite,
  readMavenSitePage,
} from "../../docs/maven-site.ts";
import { renderProject } from "../../docs/renderer.ts";
import {
  docsProject,
  fixtureDocsProject,
  temporaryDirectory,
  writeTextFile,
} from "../support/temp-project.ts";

type TestContext = Parameters<typeof temporaryDirectory>[0];

describe("mavenSitePagePath", () => {
  test("accepts relative pages inside the site, normalized", () => {
    assert.equal(mavenSitePagePath("index.html"), "index.html");
    assert.equal(mavenSitePagePath("examples/run.html"), "examples/run.html");
    assert.equal(mavenSitePagePath("./examples/run.html"), "examples/run.html");
    assert.equal(mavenSitePagePath("examples/../package.html"), "package.html");
    assert.equal(mavenSitePagePath("..notes.html"), "..notes.html");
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

describe("isInside", () => {
  test("compares by relative path rather than by string prefix", () => {
    assert.equal(isInside("/site/asciidoc", "/site/asciidoc/index.adoc"), true);
    assert.equal(
      isInside("/site/asciidoc", "/site/asciidoc-other/index.adoc"),
      false,
    );
    assert.equal(isInside("/site/asciidoc", "/site/asciidoc"), false);
    assert.equal(isInside("/site/asciidoc", "/site/index.adoc"), false);
    assert.equal(isInside("/site/asciidoc", "/site/asciidoc/..notes"), true);
  });

  test("treats a filesystem root as a parent like any other", () => {
    assert.equal(isInside("/", "/index.adoc"), true);
    assert.equal(isInside("/", "/"), false);
  });
});

describe("fragmentIds", () => {
  test("looks a fragment up decoded first, then as written", () => {
    assert.deepEqual(fragmentIds("caf%C3%A9"), ["café", "caf%C3%A9"]);
    assert.deepEqual(fragmentIds("_usage"), ["_usage"]);
    assert.deepEqual(fragmentIds("a&amp;b"), ["a&b"]);
  });

  test("keeps a malformed escape as written instead of throwing", () => {
    assert.deepEqual(fragmentIds("caf%E9%"), ["caf%E9%"]);
  });
});

describe("anchorMavenSiteIncludes", () => {
  test("anchors a page's relative include targets at its directory", () => {
    const directory = path.join(path.sep, "site", "asciidoc", "examples");
    assert.equal(
      anchorMavenSiteIncludes(
        [
          "include::shared.adoc[tag=x]",
          "include::../common.adoc[]",
          "include::{sourcedir}/x.adoc[]",
          "include::https://example.com/x.adoc[]",
          `include::${path.join(path.sep, "abs.adoc")}[]`,
          "\\include::shared.adoc[]",
          "// include::shared.adoc[]",
        ].join("\n"),
        directory,
      ),
      [
        `include::${path.join(directory, "shared.adoc")}[tag=x]`,
        `include::${path.join(path.sep, "site", "asciidoc", "common.adoc")}[]`,
        "include::{sourcedir}/x.adoc[]",
        "include::https://example.com/x.adoc[]",
        `include::${path.join(path.sep, "abs.adoc")}[]`,
        "\\include::shared.adoc[]",
        "// include::shared.adoc[]",
      ].join("\n"),
    );
  });
});

describe("readMavenSite", () => {
  // A checkout with a site under plugin/src/site, and a directory beside the
  // checkout standing in for anything outside it.
  async function writeSite(
    t: TestContext,
    items: string[],
  ): Promise<{ root: string; outside: string; descriptor: string }> {
    const parent = await temporaryDirectory(t, "micronaut-web-maven-site-");
    const root = path.join(parent, "checkout");
    const outside = path.join(parent, "elsewhere");
    const descriptor = path.join(root, "plugin", "src", "site", "site.xml");
    await writeTextFile(descriptor, siteXml(items));
    await writeTextFile(
      path.join(root, "plugin", "src", "site", "asciidoc", "index.adoc"),
      ["= Index"],
    );
    await writeTextFile(path.join(root, "plugin", "src", "notes.adoc"), [
      "= Notes",
    ]);
    await writeTextFile(path.join(outside, "asciidoc", "index.adoc"), [
      "= Elsewhere",
    ]);
    await writeTextFile(path.join(outside, "site.xml"), siteXml(items));
    return { root, outside, descriptor };
  }

  function sourceFiles(site: Awaited<ReturnType<typeof readMavenSite>>) {
    return site.menus.flatMap((menu) =>
      menu.pages.map((page) => `${page.title}:${page.sourceFile || "-"}`),
    );
  }

  test("skips items whose href leaves the asciidoc directory, and warns", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
      '<item name="Escaping" href="../notes.html"/>',
      '<item name="Absolute" href="/notes.html"/>',
      '<item name="Backslash" href="..\\notes.html"/>',
      '<item name="Goals" href="plugin-info.html"/>',
    ]);
    const warnings: string[] = [];
    t.mock.method(console, "warn", (message: string) => {
      warnings.push(message);
    });

    const site = await readMavenSite(descriptor, { checkoutRoot: root });

    assert.deepEqual(sourceFiles(site), ["Introduction:index.adoc", "Goals:-"]);
    assert.equal(
      site.menus[0].pages[0].sourcePath,
      path.join(site.asciidocDirectory!, "index.adoc"),
    );
    assert.equal(warnings.length, 3);
    assert.ok(warnings.every((warning) => /not a path inside/.test(warning)));
  });

  test("fails a strict render on an href that leaves the asciidoc directory", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Escaping" href="../notes.html"/>',
    ]);
    await assert.rejects(
      readMavenSite(descriptor, { checkoutRoot: root, strict: true }),
      /not a path inside the site/,
    );
  });

  test("does not follow a source that links outside the asciidoc directory", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Linked" href="linked.html"/>',
    ]);
    await fs.symlink(
      path.join(root, "plugin", "src", "notes.adoc"),
      path.join(root, "plugin", "src", "site", "asciidoc", "linked.adoc"),
    );
    t.mock.method(console, "warn", () => {});

    await assert.rejects(
      readMavenSite(descriptor, { checkoutRoot: root, strict: true }),
      /resolves outside/,
    );
    // Lenient renders drop the page, leaving no menu to render at all.
    await assert.rejects(
      readMavenSite(descriptor, { checkoutRoot: root }),
      /No navigation menus/,
    );
  });

  test("reads a source linked to another file inside the directory from its real path", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Alias" href="alias.html"/>',
    ]);
    const asciidoc = path.join(root, "plugin", "src", "site", "asciidoc");
    await fs.symlink(
      path.join(asciidoc, "index.adoc"),
      path.join(asciidoc, "alias.adoc"),
    );

    const site = await readMavenSite(descriptor, { checkoutRoot: root });
    const [page] = site.menus[0].pages;

    assert.equal(
      page.sourcePath,
      path.join(site.asciidocDirectory!, "index.adoc"),
    );
    assert.equal(await readMavenSitePage(site, page), "= Index");
  });

  test("refuses an asciidoc directory that links outside the checkout", async (t) => {
    const { root, outside, descriptor } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
    ]);
    const asciidoc = path.join(root, "plugin", "src", "site", "asciidoc");
    await fs.rm(asciidoc, { recursive: true });
    await fs.symlink(path.join(outside, "asciidoc"), asciidoc);

    await assert.rejects(
      readMavenSite(descriptor, { checkoutRoot: root }),
      /resolves outside/,
    );
  });

  test("refuses a site whose parent directory links outside the checkout", async (t) => {
    const { root, outside } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
    ]);
    const src = path.join(root, "plugin", "src");
    await fs.rm(src, { recursive: true });
    await fs.mkdir(src);
    await fs.symlink(outside, path.join(src, "site"));

    await assert.rejects(
      readMavenSite(path.join(src, "site", "site.xml"), { checkoutRoot: root }),
      /not a file inside/,
    );
  });

  test("refuses a descriptor that links outside the checkout", async (t) => {
    const { root, outside, descriptor } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
    ]);
    await fs.rm(descriptor);
    await fs.symlink(path.join(outside, "site.xml"), descriptor);

    await assert.rejects(
      readMavenSite(descriptor, { checkoutRoot: root }),
      /not a file inside/,
    );
  });

  test("refuses a source replaced by a link after the navigation was read", async (t) => {
    const { root, descriptor } = await writeSite(t, [
      '<item name="Introduction" href="index.html"/>',
    ]);
    const site = await readMavenSite(descriptor, { checkoutRoot: root });
    const [page] = site.menus[0].pages;
    await fs.rm(page.sourcePath!);
    await fs.symlink(
      path.join(root, "plugin", "src", "notes.adoc"),
      page.sourcePath!,
    );

    await assert.rejects(
      readMavenSitePage(site, page),
      /no longer a file inside/,
    );
  });
});

describe("Maven site rendering", () => {
  async function renderSite(
    t: TestContext,
    pageSource: string[],
    {
      strict = false,
      page = "index.adoc",
      setup = async (_asciidoc: string) => {},
    } = {},
  ): Promise<string> {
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
    const asciidoc = path.join(repository, "plugin", "src", "site", "asciidoc");
    await writeTextFile(
      path.join(repository, docsSourceFile),
      siteXml([
        `<item name="Page" href="${page.replace(/\.adoc$/, ".html")}"/>`,
      ]),
    );
    await writeTextFile(path.join(docsDirectory, "elsewhere.adoc"), [
      "Text from elsewhere.",
    ]);
    await writeTextFile(path.join(repository, "notes.adoc"), [
      "Text from the checkout.",
    ]);
    await writeTextFile(path.join(asciidoc, "shared.adoc"), [
      "Shared site text.",
    ]);
    await writeTextFile(path.join(asciidoc, page), pageSource);
    await setup(asciidoc);
    return renderProject(
      asciidoctor,
      docsDirectory,
      { ...docsProject(fixtureDocsProject), docsSourceFile },
      "",
      { strict },
    );
  }

  // A page in a subdirectory, as the plugin's examples are: its includes
  // resolve from its own directory, and nested includes from the file that
  // contains them, as Maven's site build resolves them.
  const nestedPage = {
    page: "examples/run.adoc",
    setup: async (asciidoc: string): Promise<void> => {
      await writeTextFile(path.join(asciidoc, "examples", "sibling.adoc"), [
        "Sibling text.",
        "",
        "include::parts/part.adoc[]",
      ]);
      await writeTextFile(
        path.join(asciidoc, "examples", "parts", "part.adoc"),
        ["Nested part text."],
      );
      await writeTextFile(path.join(asciidoc, "examples", "shared.adoc"), [
        "Example shared text.",
      ]);
      await writeTextFile(path.join(asciidoc, "common.adoc"), [
        "Common site text.",
      ]);
      await writeTextFile(path.join(asciidoc, "..", "escape.adoc"), [
        "Text beside the asciidoc directory.",
      ]);
    },
  };

  test("resolves a nested page's includes from its own directory", async (t) => {
    const html = await renderSite(
      t,
      [
        "= Run",
        "",
        "include::sibling.adoc[]",
        "",
        "include::shared.adoc[]",
        "",
        "include::../common.adoc[]",
      ],
      { ...nestedPage, strict: true },
    );
    assert.match(html, /Sibling text\./);
    // The page's own directory wins over the asciidoc directory's file.
    assert.match(html, /Example shared text\./);
    assert.doesNotMatch(html, /Shared site text\./);
    assert.match(html, /Nested part text\./);
    assert.match(html, /Common site text\./);
  });

  test("refuses a nested page's include that leaves the asciidoc directory", async (t) => {
    const source = [
      "= Run",
      "",
      "include::../../escape.adoc[]",
      "",
      "Own text.",
    ];
    const html = await renderSite(t, source, nestedPage);
    assert.match(html, /Own text\./);
    assert.doesNotMatch(html, /Text beside the asciidoc directory/);
    await assert.rejects(
      renderSite(t, source, { ...nestedPage, strict: true }),
      /illegal reference to ancestor|include file not/,
    );
  });

  test("includes files from the asciidoc directory", async (t) => {
    const html = await renderSite(
      t,
      ["= Index", "", "include::shared.adoc[]"],
      { strict: true },
    );
    assert.match(html, /Shared site text\./);
  });

  test("refuses includes that reach above the asciidoc directory", async (t) => {
    const html = await renderSite(t, [
      "= Index",
      "",
      "include::../../../../notes.adoc[]",
      "",
      "include::../../../../../../elsewhere.adoc[]",
      "",
      "Own text.",
    ]);

    assert.match(html, /Own text\./);
    assert.doesNotMatch(html, /Text from the checkout/);
    assert.doesNotMatch(html, /Text from elsewhere/);
  });

  test("refuses an include through a link that leads outside the asciidoc directory", async (t) => {
    const source = ["= Index", "", "include::linked.adoc[]", "", "Own text."];
    const setup = async (asciidoc: string): Promise<void> => {
      await fs.symlink(
        path.join(asciidoc, "..", "..", "..", "..", "notes.adoc"),
        path.join(asciidoc, "linked.adoc"),
      );
    };

    const html = await renderSite(t, source, { setup });
    assert.match(html, /Own text\./);
    assert.doesNotMatch(html, /Text from the checkout/);
    await assert.rejects(
      renderSite(t, source, { setup, strict: true }),
      /include file not readable/,
    );
  });
});

function siteXml(items: string[]): string[] {
  return [
    "<project><body>",
    '<menu name="Overview">',
    ...items,
    "</menu>",
    "</body></project>",
  ];
}
