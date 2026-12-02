import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import vm from "node:vm";

import { resolveGuideVariantPreference } from "../../../src/lib/guide-variant-resolver.ts";
import { clientRedirectDocument } from "../../../src/lib/route-compatibility.ts";
import {
  readSharedPreferenceCookie,
  writeSharedPreferenceCookie,
} from "../../../src/lib/shared-preference-cookie.ts";

const globals = globalThis as unknown as Record<string, unknown>;

/**
 * A cookie jar standing in for `document.cookie`: it keeps name=value pairs
 * and, like a browser on a public suffix, ignores any write whose domain
 * attribute `rejectDomain` refuses.
 */
function stubCookies(
  hostname: string,
  rejectDomain: (domain: string) => boolean,
) {
  const jar = new Map<string, string>();
  const writes: string[] = [];
  globals.window = { location: { hostname } };
  globals.document = {
    get cookie() {
      return Array.from(jar, ([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(value: string) {
      writes.push(value);
      const domain = /;\s*domain=([^;]+)/i.exec(value)?.[1];
      if (domain && rejectDomain(domain)) {
        return;
      }
      const [pair] = value.split(";");
      const index = pair.indexOf("=");
      jar.set(pair.slice(0, index), pair.slice(index + 1));
    },
  };
  return writes;
}

afterEach(() => {
  delete globals.window;
  delete globals.document;
});

describe("shared preference cookie", () => {
  test("falls back to a host-only cookie when the parent domain is refused", () => {
    const writes = stubCookies(
      "micronaut-projects.github.io",
      (domain) => domain === ".github.io",
    );

    writeSharedPreferenceCookie("micronaut-code-language", "kotlin");

    assert.equal(writes.length, 2);
    assert.match(writes[0], /; domain=\.github\.io$/);
    assert.doesNotMatch(writes[1], /domain=/);
    assert.equal(
      readSharedPreferenceCookie("micronaut-code-language"),
      "kotlin",
    );
  });

  test("keeps the parent-domain cookie when the browser accepts it", () => {
    const writes = stubCookies("docs.micronaut.io", () => false);

    writeSharedPreferenceCookie("micronaut-code-language", "groovy");

    assert.equal(writes.length, 1);
    assert.match(writes[0], /; domain=\.micronaut\.io$/);
    assert.equal(
      readSharedPreferenceCookie("micronaut-code-language"),
      "groovy",
    );
  });
});

describe("guide variant preference", () => {
  test("a newer shared language replaces a saved Python/Pyronaut choice", () => {
    assert.deepEqual(
      resolveGuideVariantPreference({
        stored: { language: "python", buildTool: "pyronaut" },
        cookieLanguage: "kotlin",
      }),
      { language: "kotlin", buildTool: "gradle" },
    );
    assert.deepEqual(
      resolveGuideVariantPreference({
        stored: { language: "python", buildTool: "pyronaut" },
        cookieLanguage: "kotlin",
        cookieBuildTool: "maven",
      }),
      { language: "kotlin", buildTool: "maven" },
    );
  });

  test("Python pairs with Pyronaut whatever build tool was saved", () => {
    assert.deepEqual(
      resolveGuideVariantPreference({
        stored: { language: "java", buildTool: "maven" },
        cookieLanguage: "python",
        cookieBuildTool: "maven",
      }),
      { language: "python", buildTool: "pyronaut" },
    );
  });

  test("a lone build tool completes with Java", () => {
    assert.deepEqual(
      resolveGuideVariantPreference({ cookieBuildTool: "maven" }),
      { language: "java", buildTool: "maven" },
    );
    assert.deepEqual(
      resolveGuideVariantPreference({ cookieLanguage: "groovy" }),
      { language: "groovy", buildTool: "gradle" },
    );
  });

  test("an explicit build tool picks a language it builds", () => {
    // Gradle or Maven never stay on a saved Python choice.
    assert.deepEqual(
      resolveGuideVariantPreference({
        query: { buildTool: "maven" },
        stored: { language: "python", buildTool: "pyronaut" },
        cookieLanguage: "python",
      }),
      { language: "java", buildTool: "maven" },
    );
    // A saved JVM language is kept.
    assert.deepEqual(
      resolveGuideVariantPreference({
        query: { buildTool: "gradle" },
        cookieLanguage: "kotlin",
      }),
      { language: "kotlin", buildTool: "gradle" },
    );
    // Pyronaut forces Python.
    assert.deepEqual(
      resolveGuideVariantPreference({
        query: { buildTool: "pyronaut" },
        cookieLanguage: "kotlin",
        cookieBuildTool: "maven",
      }),
      { language: "python", buildTool: "pyronaut" },
    );
  });

  test("the query wins and nothing saved leaves the default", () => {
    assert.deepEqual(
      resolveGuideVariantPreference({
        query: { language: "groovy" },
        cookieLanguage: "kotlin",
        cookieBuildTool: "maven",
      }),
      { language: "groovy", buildTool: "maven" },
    );
    assert.deepEqual(
      resolveGuideVariantPreference({ query: { buildTool: "pyronaut" } }),
      { language: "python", buildTool: "pyronaut" },
    );
    assert.equal(resolveGuideVariantPreference({}), undefined);
  });
});

describe("language-neutral guide redirect", () => {
  const variants = ["java", "kotlin", "groovy", "python"].flatMap((language) =>
    (language === "python" ? ["pyronaut"] : ["gradle", "maven"]).map(
      (buildTool) => ({
        language,
        buildTool,
        destination: `/guides/demo-${buildTool}-${language}/`,
      }),
    ),
  );

  function redirectFor({
    cookie = "",
    stored,
    search = "",
  }: {
    cookie?: string;
    stored?: { language: string; buildTool: string };
    search?: string;
  }) {
    const html = clientRedirectDocument(
      "/guides/demo-gradle-java/",
      "Demo",
      variants,
    );
    // The embedded resolver spans lines; the statement ends the script.
    const start = html.indexOf("location.replace(");
    assert.ok(start > 0, "redirect script");
    const script = html.slice(start, html.indexOf("\n</script>", start));
    let destination = "";
    vm.runInNewContext(script, {
      document: { cookie },
      localStorage: {
        getItem: (key: string) =>
          key === "micronaut-guides-variant-preference" && stored
            ? JSON.stringify(stored)
            : null,
      },
      location: {
        search,
        hash: "",
        replace: (value: string) => {
          destination = value;
        },
      },
      URLSearchParams,
    });
    return destination;
  }

  test("opens the shared language over a saved Python choice", () => {
    assert.equal(
      redirectFor({
        cookie: "micronaut-code-language=kotlin",
        stored: { language: "python", buildTool: "pyronaut" },
      }),
      "/guides/demo-gradle-kotlin/",
    );
  });

  test("opens Java/Maven for a lone Maven cookie", () => {
    assert.equal(
      redirectFor({ cookie: "micronaut-build-tool=maven" }),
      "/guides/demo-maven-java/",
    );
  });

  test("an explicit build tool opens a variant that build tool builds", () => {
    assert.equal(
      redirectFor({
        cookie: "micronaut-code-language=python",
        stored: { language: "python", buildTool: "pyronaut" },
        search: "?build=maven",
      }),
      "/guides/demo-maven-java/?build=maven",
    );
    assert.equal(
      redirectFor({
        cookie: "micronaut-code-language=groovy",
        search: "?build=maven",
      }),
      "/guides/demo-maven-groovy/?build=maven",
    );
    assert.equal(
      redirectFor({
        cookie: "micronaut-code-language=kotlin; micronaut-build-tool=maven",
        search: "?build=pyronaut",
      }),
      "/guides/demo-pyronaut-python/?build=pyronaut",
    );
  });

  test("keeps the query and falls back to the default", () => {
    assert.equal(
      redirectFor({
        cookie: "micronaut-code-language=kotlin",
        search: "?lang=Groovy",
      }),
      "/guides/demo-gradle-groovy/?lang=Groovy",
    );
    assert.equal(redirectFor({}), "/guides/demo-gradle-java/");
  });
});
