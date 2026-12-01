export type CodePreferenceQuery = {
  language?: string;
  buildTool?: string;
  configFormat?: string;
};

/**
 * `?lang=`, `?build=` and `?config-format=` pick the snippet tabs and guide
 * variant for a shared link, e.g. `?lang=python&build=pyronaut` or
 * `?config-format=toml`. They override the saved cookie preferences for that
 * page only and are never persisted, so any value a tab or variant uses works,
 * including ones the site-wide preference lacks.
 */
export function readCodePreferenceQuery(): CodePreferenceQuery {
  const params = new URLSearchParams(window.location.search);
  const value = (name: string) =>
    params.get(name)?.trim().toLowerCase() || undefined;
  const configFormat = value("config-format");
  return {
    language: value("lang"),
    buildTool: value("build"),
    // Groovy and JSON configuration tabs are named apart from the code tabs,
    // so `config-format=groovy` never switches code examples to Groovy.
    configFormat:
      configFormat === "groovy" || configFormat === "json"
        ? `${configFormat}-config`
        : configFormat,
  };
}

/**
 * An explicit language choice (the header menu, a guide picker) replaces a
 * shared link's `?lang=`, and a `?build=` that cannot build that language
 * (Pyronaut for a JVM language, Gradle or Maven for Python). Left in place,
 * they would keep overriding the saved choice, and a guide would redirect
 * straight back to the queried variant. Other parameters and the fragment are
 * kept. A picker that chose the build tool too passes `choseBuildTool`, which
 * replaces `?build=` as well.
 */
export function dropConflictingCodeQuery(
  language: string,
  choseBuildTool = false,
): void {
  const url = new URL(window.location.href);
  const buildTool = url.searchParams.get("build")?.trim().toLowerCase();
  const conflictingBuildTool =
    buildTool !== undefined &&
    (choseBuildTool || (language === "python") !== (buildTool === "pyronaut"));
  if (!url.searchParams.has("lang") && !conflictingBuildTool) {
    return;
  }
  url.searchParams.delete("lang");
  if (conflictingBuildTool) {
    url.searchParams.delete("build");
  }
  window.history.replaceState(window.history.state, "", url);
}
