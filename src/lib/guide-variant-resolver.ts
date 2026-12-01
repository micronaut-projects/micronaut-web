export type GuideVariantChoice = {
  language: string;
  buildTool: string;
};

export type GuideVariantPreferenceSources = {
  /** `?lang=`/`?build=`, lower-cased; they win for a shared link. */
  query?: { language?: string; buildTool?: string };
  /** The guides-origin preference saved in localStorage. */
  stored?: { language?: string; buildTool?: string };
  /** The shared `micronaut-code-language` cookie. */
  cookieLanguage?: string;
  /** The shared `micronaut-build-tool` cookie. */
  cookieBuildTool?: string;
};

/**
 * The single rule for which guide variant a reader prefers, used by the guide
 * pickers and by the language-neutral guide redirect, whose inline script
 * embeds this function's source. It must therefore stay self-contained: no
 * imports, no references outside its body, and only syntax every supported
 * browser runs untranspiled.
 *
 * - The query wins for that page.
 * - The shared language cookie wins over the guides-origin preference: it is
 *   written by every language choice on any surface (header menu, docs snippet
 *   tab, guide picker), so it is the latest one.
 * - Python pairs only with Pyronaut, and the JVM languages only with Gradle or
 *   Maven, so a stale Pyronaut never sticks to Kotlin and vice versa.
 * - A partial preference is completed with Java and Gradle, so a lone Maven
 *   choice still opens Java/Maven.
 *
 * Undefined when nothing was chosen, leaving the build-time default.
 */
export function resolveGuideVariantPreference(
  sources: GuideVariantPreferenceSources,
): GuideVariantChoice | undefined {
  const languages = ["java", "kotlin", "groovy", "python"];
  const jvmBuildTools = ["gradle", "maven"];
  const known = (value: string | undefined, values: string[]) =>
    value && values.indexOf(value) >= 0 ? value : undefined;
  const query = sources.query || {};
  const stored = sources.stored || {};
  const savedLanguage =
    known(sources.cookieLanguage, languages) ||
    known(stored.language, languages);
  const savedJvmBuildTool =
    known(sources.cookieBuildTool, jvmBuildTools) ||
    known(stored.buildTool, jvmBuildTools);
  const savedPyronaut = stored.buildTool === "pyronaut";
  if (
    !query.language &&
    !query.buildTool &&
    !savedLanguage &&
    !savedJvmBuildTool &&
    !savedPyronaut
  ) {
    return undefined;
  }
  const language =
    query.language ||
    (query.buildTool === "pyronaut" ? "python" : undefined) ||
    savedLanguage ||
    (savedPyronaut && !savedJvmBuildTool ? "python" : "java");
  const buildTool =
    query.buildTool ||
    (language === "python" ? "pyronaut" : savedJvmBuildTool || "gradle");
  return { language, buildTool };
}

/**
 * Best variant for a preference: exact language and build tool match, then
 * language-only, mirroring the server-side `preferredGuideOption` fallbacks.
 * Self-contained for the same reason as `resolveGuideVariantPreference`.
 */
export function matchGuideVariant<
  Variant extends { language: string; buildTool: string },
>(variants: Variant[], preference: GuideVariantChoice): Variant | undefined {
  return (
    variants.find(
      (variant) =>
        variant.language === preference.language &&
        variant.buildTool === preference.buildTool,
    ) || variants.find((variant) => variant.language === preference.language)
  );
}
