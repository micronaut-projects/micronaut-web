import {
  isProgrammingLanguage,
  readProgrammingLanguageCookiePreference,
  saveProgrammingLanguagePreference,
} from "@/lib/programming-language-preference";
import {
  isBuildTool,
  readBuildToolCookiePreference,
  saveBuildToolPreference,
} from "@/lib/build-tool-preference";
import { readCodePreferenceQuery } from "@/lib/code-preference-query";
import { resolveGuideVariantPreference } from "@/lib/guide-variant-resolver";

export { matchGuideVariant } from "@/lib/guide-variant-resolver";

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

function readStoredGuideVariantPreference():
  GuideVariantPreference | undefined {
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

/**
 * Saves the guide preference and mirrors it to the shared cookies, so every
 * surface, and the shared cookies' precedence in `readGuideVariantPreference`,
 * agree with the latest guide choice (Python included). The language cookie is
 * only rewritten when it changes, which ends the language-event round trip
 * through `guide-variant-persistence`.
 */
export function saveGuideVariantPreference(preference: GuideVariantPreference) {
  try {
    localStorage.setItem(
      GUIDE_VARIANT_PREFERENCE_STORAGE_KEY,
      JSON.stringify(preference),
    );
  } catch {
    // The change event still updates the current page without storage.
  }

  if (
    isProgrammingLanguage(preference.language) &&
    readProgrammingLanguageCookiePreference() !== preference.language
  ) {
    saveProgrammingLanguagePreference(preference.language);
  }
  if (isBuildTool(preference.buildTool)) {
    saveBuildToolPreference(preference.buildTool);
  }

  window.dispatchEvent(
    new CustomEvent<GuideVariantPreference>(GUIDE_VARIANT_PREFERENCE_EVENT, {
      detail: preference,
    }),
  );
}
