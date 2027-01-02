import assert from "node:assert/strict";
import { before, beforeEach, describe, test } from "node:test";

/**
 * A browser with cookies disabled: every `document.cookie` write is ignored.
 * The guide reader's persistence script is loaded into it, so each test
 * follows one selection through the same listeners a guide page runs.
 */
const storage = new Map<string, string>();
const location = {
  hostname: "guides.micronaut.io",
  href: "https://guides.micronaut.io/demo-gradle-java/",
  search: "",
  hash: "",
  pathname: "/demo-gradle-java/",
  replace: () => {},
};
function visit(url: string) {
  const parsed = new URL(url);
  location.href = parsed.href;
  location.search = parsed.search;
  location.hash = parsed.hash;
  location.pathname = parsed.pathname;
}
const page = Object.assign(new EventTarget(), {
  location,
  history: {
    state: null,
    replaceState: (_state: unknown, _title: string, url: URL | string) =>
      visit(String(url)),
  },
});
const globals = globalThis as unknown as Record<string, unknown>;
const documentListeners = new Map<string, (event: unknown) => void>();
class StubElement {}
globals.Element = StubElement;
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
  addEventListener: (type: string, listener: (event: unknown) => void) =>
    documentListeners.set(type, listener),
};

/** A click on a "Different variants" link, as the guide reader sees it. */
function clickVariantLink(
  language: string,
  buildTool: string,
  modifiers: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean } = {},
) {
  const link = {
    dataset: {
      guideVariantLanguage: language,
      guideVariantBuildTool: buildTool,
    },
  };
  const target = Object.assign(Object.create(StubElement.prototype), {
    closest: () => link,
  });
  documentListeners.get("click")?.({
    target,
    button: 0,
    defaultPrevented: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers,
  });
}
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
      JSON.stringify({ language: "kotlin", buildTool: "gradle" }),
    );

    buildTool.saveBuildToolPreference("maven");

    assert.deepEqual(counts, { language: 0, buildTool: 1, guide: 1 });
    assert.deepEqual(storedGuidePreference(), {
      language: "kotlin",
      buildTool: "maven",
    });
  });

  test("a Maven tab moving Python to Java announces Java once", () => {
    storage.set(
      guides.GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
      JSON.stringify({ language: "python", buildTool: "pyronaut" }),
    );
    const announced: unknown[] = [];
    const listener = (event: Event) =>
      announced.push((event as CustomEvent<{ language: string }>).detail);
    page.addEventListener(language.PROGRAMMING_LANGUAGE_EVENT, listener);

    buildTool.saveBuildToolPreference("maven");
    page.removeEventListener(language.PROGRAMMING_LANGUAGE_EVENT, listener);

    // The header menu and snippets hear Java, and nothing fires again.
    assert.deepEqual(announced, [{ language: "java" }]);
    assert.deepEqual(counts, { language: 1, buildTool: 1, guide: 2 });
    assert.deepEqual(storedGuidePreference(), {
      language: "java",
      buildTool: "maven",
    });
  });

  test("a variant link keeps its language over a stale lang query", () => {
    visit(
      "https://guides.micronaut.io/demo-gradle-java/?lang=java&ref=share#setup",
    );

    clickVariantLink("kotlin", "gradle");
    visit("https://guides.micronaut.io/demo-gradle-java/");

    assert.deepEqual(storedGuidePreference(), {
      language: "kotlin",
      buildTool: "gradle",
    });
    assert.deepEqual(counts, { language: 1, buildTool: 1, guide: 3 });
  });

  test("a variant link's choice is still readable when storage rejects it", (t) => {
    t.mock.method(globals.localStorage as Storage, "setItem", () => {
      throw new Error("QuotaExceededError");
    });
    visit("https://guides.micronaut.io/demo-gradle-java/?lang=java");

    clickVariantLink("kotlin", "maven");

    assert.equal(guides.guideVariantPreferenceSavedSincePageLoad(), true);
    assert.deepEqual(guides.readSavedGuideVariantPreference(), {
      language: "kotlin",
      buildTool: "maven",
    });
    visit("https://guides.micronaut.io/demo-gradle-java/");
  });

  test("a variant link leaves the source URL for Back", () => {
    const shared =
      "https://guides.micronaut.io/demo-gradle-java/?lang=java&ref=share#setup";
    visit(shared);

    clickVariantLink("kotlin", "gradle");

    assert.equal(location.href, shared);
    visit("https://guides.micronaut.io/demo-gradle-java/");
  });

  test("a modified variant click saves nothing", () => {
    storage.set(
      guides.GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
      JSON.stringify({ language: "java", buildTool: "gradle" }),
    );

    clickVariantLink("kotlin", "gradle", { metaKey: true });
    clickVariantLink("kotlin", "gradle", { ctrlKey: true });
    clickVariantLink("kotlin", "gradle", { shiftKey: true });

    assert.deepEqual(counts, { language: 0, buildTool: 0, guide: 0 });
    assert.deepEqual(storedGuidePreference(), {
      language: "java",
      buildTool: "gradle",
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
