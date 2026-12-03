import { readCodePreferenceQuery } from "../lib/code-preference-query.ts";
import {
  GUIDE_VARIANT_PREFERENCE_EVENT,
  matchGuideVariant,
  normalizeGuidePreference,
  readGuideVariantPreference,
  readSavedGuideVariantPreference,
  saveGuideVariantPreference,
  type GuideVariantPreference,
} from "../lib/guide-variant-preference.ts";
import {
  isProgrammingLanguage,
  notifyProgrammingLanguageChange,
  PROGRAMMING_LANGUAGE_EVENT,
  type ProgrammingLanguage,
} from "../lib/programming-language-preference.ts";
import {
  BUILD_TOOL_EVENT,
  isBuildTool,
  readBuildToolCookiePreference,
} from "../lib/build-tool-preference.ts";
import { resolveGuideVariantPreference } from "../lib/guide-variant-resolver.ts";

function guideVariantLinks() {
  return Array.from(
    document.querySelectorAll<HTMLAnchorElement>(
      "a[data-guide-variant-language][data-guide-variant-build-tool]",
    ),
    (link) => ({
      link,
      language: link.dataset.guideVariantLanguage || "",
      buildTool: link.dataset.guideVariantBuildTool || "",
    }),
  );
}

// Opens this guide's variant for a preference, keeping the query and hash.
function openGuideVariant(preference: GuideVariantPreference | undefined) {
  const match =
    preference && matchGuideVariant(guideVariantLinks(), preference);
  if (match && match.link.getAttribute("aria-current") !== "page") {
    window.location.replace(
      match.link.pathname + window.location.search + window.location.hash,
    );
  }
}

// `?lang=`/`?build=` open the matching variant of this guide, keeping the
// query so the link still says what it asked for.
const query = readCodePreferenceQuery();
if (query.language || query.buildTool) {
  openGuideVariant(readGuideVariantPreference());
}

// Picking a language or build tool above the guide switches to that variant;
// a clicked variant link is already navigating there.
let followingVariantLink = false;
window.addEventListener(GUIDE_VARIANT_PREFERENCE_EVENT, (event) => {
  if (followingVariantLink) {
    return;
  }
  openGuideVariant((event as CustomEvent<GuideVariantPreference>).detail);
});

// Choosing a variant from the guide reader's "Different variants" list stores
// the same preference the guides index uses for its "Read" links, and tells
// the page (header menu, snippets) once.
//
// The source URL is left alone: the link already points at the explicit
// variant without any query, so Back still returns to a shared link's
// ?lang=/?build=, and the listeners below read the saved preference without
// the query, so that query is never written back over this choice.
//
// A modified click (Ctrl/Cmd/Shift/Alt) opens the variant elsewhere while
// this tab stays on its own variant, so it saves nothing: the reader is
// looking at another variant, not switching to it. Middle-clicks fire
// `auxclick`, not `click`, and are likewise ignored.
document.addEventListener("click", (event) => {
  const target = event.target;
  if (
    !(target instanceof Element) ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  const link = target.closest<HTMLAnchorElement>(
    "a[data-guide-variant-language][data-guide-variant-build-tool]",
  );
  const language = link?.dataset.guideVariantLanguage;
  const buildTool = link?.dataset.guideVariantBuildTool;
  if (language && buildTool) {
    followingVariantLink = true;
    saveGuideVariantPreference({ language, buildTool });
  }
});

// The listeners below follow a choice the reader just made, so they read the
// saved preference without the page's query: a stale ?lang= must not undo it.

// When the global language changes (header menu, docs tab, guide picker),
// update the guide preference, keeping the build tool where it pairs with the
// new language: Python takes Pyronaut, the JVM languages Gradle or Maven.
// `notify: false`: this only follows the event, so it must never re-fire it.
window.addEventListener(PROGRAMMING_LANGUAGE_EVENT, (event) => {
  const detail = (event as CustomEvent<{ language?: ProgrammingLanguage }>)
    .detail;
  if (!isProgrammingLanguage(detail?.language)) {
    return;
  }
  const next = resolveGuideVariantPreference({
    stored: readSavedGuideVariantPreference(),
    cookieLanguage: detail.language,
    cookieBuildTool: readBuildToolCookiePreference(),
  });
  if (next) {
    saveGuideVariantPreference(normalizeGuidePreference(next), {
      notify: false,
    });
  }
});

// A Gradle or Maven choice (a docs snippet tab) cannot build Python, so it
// moves a Python preference to Java. That changes the language, which the
// header menu and snippets must hear about: announce it once. The language
// listener above only stores, never announces, so this cannot loop.
window.addEventListener(BUILD_TOOL_EVENT, (event) => {
  const detail = (event as CustomEvent<{ buildTool?: string }>).detail;
  if (!isBuildTool(detail?.buildTool)) {
    return;
  }
  const existing = readSavedGuideVariantPreference();
  const currentLanguage =
    !existing?.language || existing.language === "python"
      ? "java"
      : existing.language;
  saveGuideVariantPreference(
    normalizeGuidePreference({
      language: currentLanguage,
      buildTool: detail.buildTool,
    }),
    { notify: false },
  );
  if (
    existing?.language !== currentLanguage &&
    isProgrammingLanguage(currentLanguage)
  ) {
    notifyProgrammingLanguageChange(currentLanguage);
  }
});
