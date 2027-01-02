// Relative imports, so the node tests can load this module.
import {
  isProgrammingLanguage,
  notifyProgrammingLanguageChange,
  persistProgrammingLanguagePreference,
  readProgrammingLanguageCookiePreference,
} from "./programming-language-preference.ts";
import {
  isBuildTool,
  notifyBuildToolChange,
  persistBuildToolPreference,
  readBuildToolCookiePreference,
} from "./build-tool-preference.ts";
import { readCodePreferenceQuery } from "./code-preference-query.ts";
import { resolveGuideVariantPreference } from "./guide-variant-resolver.ts";

export { matchGuideVariant } from "./guide-variant-resolver.ts";

export type GuideVariantPreference = {
  language: string;
  buildTool: string;
};

export const GUIDE_VARIANT_PREFERENCE_STORAGE_KEY =
  "micronaut-guides-variant-preference";
export const GUIDE_VARIANT_PREFERENCE_EVENT =
  "micronaut-guides-variant-preference-change";

/** Matches `preferredGuideOption`, so stored and server defaults agree. */
export const DEFAULT_GUIDE_VARIANT_PREFERENCE: GuideVariantPreference = {
  language: "java",
  buildTool: "gradle",
};

export function isGuideVariantPreference(
  value: unknown,
): value is GuideVariantPreference {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as GuideVariantPreference).language === "string" &&
    typeof (value as GuideVariantPreference).buildTool === "string"
  );
}

export function isGuideLanguage(
  language: string,
): language is "java" | "kotlin" | "groovy" | "python" {
  return (
    language === "java" ||
    language === "kotlin" ||
    language === "groovy" ||
    language === "python"
  );
}

export function isGuideBuildTool(
  buildTool: string,
): buildTool is "gradle" | "maven" | "pyronaut" {
  return (
    buildTool === "gradle" || buildTool === "maven" || buildTool === "pyronaut"
  );
}

export function normalizeGuidePreference(
  preference: GuideVariantPreference,
): GuideVariantPreference {
  return {
    language: isGuideLanguage(preference.language)
      ? preference.language
      : DEFAULT_GUIDE_VARIANT_PREFERENCE.language,
    buildTool: isGuideBuildTool(preference.buildTool)
      ? preference.buildTool
      : DEFAULT_GUIDE_VARIANT_PREFERENCE.buildTool,
  };
}

/**
 * The reader's guide variant: the URL query, then the shared language and
 * build-tool cookies, then this origin's saved preference, resolved by
 * `resolveGuideVariantPreference` — the same rule the language-neutral guide
 * redirect runs.
 */
export function readGuideVariantPreference():
  GuideVariantPreference | undefined {
  const query = readCodePreferenceQuery();
  const resolved = resolveGuideVariantPreference({
    query: { language: query.language, buildTool: query.buildTool },
    stored: readStoredGuideVariantPreference(),
    cookieLanguage: readProgrammingLanguageCookiePreference(),
    cookieBuildTool: readBuildToolCookiePreference(),
  });
  // A query keeps any value a variant uses; saved choices are normalized.
  return resolved && !query.language && !query.buildTool
    ? normalizeGuidePreference(resolved)
    : resolved;
}

/**
 * The saved preference alone, without a shared link's `?lang=`/`?build=`.
 * Listeners that follow a reader's explicit choice read this, so a stale
 * query on the open page never overwrites the choice that was just made.
 */
export function readSavedGuideVariantPreference():
  GuideVariantPreference | undefined {
  const resolved = resolveGuideVariantPreference({
    stored: readStoredGuideVariantPreference(),
    cookieLanguage: readProgrammingLanguageCookiePreference(),
    cookieBuildTool: readBuildToolCookiePreference(),
  });
  return resolved && normalizeGuidePreference(resolved);
}

function readStoredGuideVariantPreference():
  GuideVariantPreference | undefined {
  if (unstoredPreference) {
    return unstoredPreference;
  }
  try {
    const serialized = localStorage.getItem(
      GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
    );
    if (serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (isGuideVariantPreference(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Unavailable storage leaves the shared cookies to decide.
  }
  return undefined;
}

let savedSincePageLoad = false;
// The latest choice while storage rejects it, so this page still follows it.
let unstoredPreference: GuideVariantPreference | undefined;

/**
 * Whether a guide preference was already saved on this page, by any control.
 * A picker that hydrates late checks this, so a shared link's query never
 * replaces a choice the reader made while the picker was loading.
 */
export function guideVariantPreferenceSavedSincePageLoad(): boolean {
  return savedSincePageLoad;
}

/**
 * Saves the guide preference and mirrors it to the shared cookies, so every
 * surface, and the shared cookies' precedence in `readGuideVariantPreference`,
 * agree with the latest guide choice (Python included).
 *
 * A reader's own choice (`notify`, the default) also fires the language and
 * build-tool events, so the header menu and docs snippets follow it. A
 * listener of those events that derives a guide preference from them passes
 * `notify: false`, so no listener ever re-fires them: one selection notifies
 * the page once, whether or not the cookie writes stick.
 */
export function saveGuideVariantPreference(
  preference: GuideVariantPreference,
  { notify = true }: { notify?: boolean } = {},
) {
  savedSincePageLoad = true;
  try {
    localStorage.setItem(
      GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
      JSON.stringify(preference),
    );
    unstoredPreference = undefined;
  } catch {
    // The current page still follows the choice without storage.
    unstoredPreference = preference;
  }
  const language = isProgrammingLanguage(preference.language)
    ? preference.language
    : undefined;
  const buildTool = isBuildTool(preference.buildTool)
    ? preference.buildTool
    : undefined;
  if (language) {
    persistProgrammingLanguagePreference(language);
  }
  if (buildTool) {
    persistBuildToolPreference(buildTool);
  }

  window.dispatchEvent(
    new CustomEvent<GuideVariantPreference>(GUIDE_VARIANT_PREFERENCE_EVENT, {
      detail: preference,
    }),
  );
  if (notify && language) {
    notifyProgrammingLanguageChange(language);
  }
  if (notify && buildTool) {
    notifyBuildToolChange(buildTool);
  }
}
