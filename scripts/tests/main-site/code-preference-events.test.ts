import assert from "node:assert/strict";
import { before, beforeEach, describe, test } from "node:test";

/**
 * A browser with cookies disabled: every `document.cookie` write is ignored.
 * The guide reader's persistence script is loaded into it, so each test
 * follows one selection through the same listeners a guide page runs.
 */
const storage = new Map<string, string>();
const page = Object.assign(new EventTarget(), {
  location: {
    hostname: "guides.micronaut.io",
    href: "https://guides.micronaut.io/demo-gradle-java/",
    search: "",
    hash: "",
    pathname: "/demo-gradle-java/",
    replace: () => {},
  },
});
const globals = globalThis as unknown as Record<string, unknown>;
globals.window = page;
globals.document = {
  get cookie() {
    return "";
  },
  set cookie(_value: string) {
    // Refused.
  },
  documentElement: { dataset: {} as Record<string, string> },
  querySelectorAll: () => [],
  addEventListener: () => {},
};
globals.localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => void storage.set(key, value),
};

type Preferences =
  typeof import("../../../src/lib/guide-variant-preference.ts");
type Language =
  typeof import("../../../src/lib/programming-language-preference.ts");
type BuildTool = typeof import("../../../src/lib/build-tool-preference.ts");

let guides: Preferences;
let language: Language;
let buildTool: BuildTool;
const counts = { language: 0, buildTool: 0, guide: 0 };

before(async () => {
  guides = await import("../../../src/lib/guide-variant-preference.ts");
  language =
    await import("../../../src/lib/programming-language-preference.ts");
  buildTool = await import("../../../src/lib/build-tool-preference.ts");
  await import("../../../src/scripts/guide-variant-persistence.ts");
  page.addEventListener(language.PROGRAMMING_LANGUAGE_EVENT, () => {
    counts.language += 1;
  });
  page.addEventListener(buildTool.BUILD_TOOL_EVENT, () => {
    counts.buildTool += 1;
  });
  page.addEventListener(guides.GUIDE_VARIANT_PREFERENCE_EVENT, () => {
    counts.guide += 1;
  });
});

beforeEach(() => {
  storage.clear();
  counts.language = 0;
  counts.buildTool = 0;
  counts.guide = 0;
});

function storedGuidePreference() {
  return JSON.parse(
    storage.get(guides.GUIDE_VARIANT_PREFERENCE_STORAGE_KEY) ?? "null",
  );
}

describe("code preference events with cookies disabled", () => {
  test("a header menu or snippet tab language notifies the page once", () => {
    language.saveProgrammingLanguagePreference("kotlin");

    assert.deepEqual(counts, { language: 1, buildTool: 0, guide: 1 });
    assert.deepEqual(storedGuidePreference(), {
      language: "kotlin",
      buildTool: "gradle",
    });
  });

  test("a snippet build-tool tab notifies the page once", () => {
    storage.set(
      guides.GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
      JSON.stringify({ language: "python", buildTool: "pyronaut" }),
    );

    buildTool.saveBuildToolPreference("maven");

    assert.deepEqual(counts, { language: 0, buildTool: 1, guide: 1 });
    assert.deepEqual(storedGuidePreference(), {
      language: "java",
      buildTool: "maven",
    });
  });

  test("a guide picker or variant choice notifies the page once", () => {
    guides.saveGuideVariantPreference({
      language: "groovy",
      buildTool: "maven",
    });

    // Its own guide event, then the reader's update following the language
    // and build-tool events, none of which fire again.
    assert.deepEqual(counts, { language: 1, buildTool: 1, guide: 3 });
    assert.deepEqual(storedGuidePreference(), {
      language: "groovy",
      buildTool: "maven",
    });
  });
});
