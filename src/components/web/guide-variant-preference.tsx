import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  isBuildTool,
  saveBuildToolPreference,
} from "@/lib/build-tool-preference";
import {
  dropConflictingCodeQuery,
  readCodePreferenceQuery,
} from "@/lib/code-preference-query";
import {
  isConfigFormat,
  saveConfigFormatPreference,
} from "@/lib/config-format-preference";
import {
  DEFAULT_GUIDE_VARIANT_PREFERENCE,
  GUIDE_VARIANT_PREFERENCE_EVENT,
  guideVariantPreferenceSavedSincePageLoad,
  isGuideLanguage,
  normalizeGuidePreference,
  readGuideVariantPreference,
  readSavedGuideVariantPreference,
  saveGuideVariantPreference,
  type GuideVariantPreference,
} from "@/lib/guide-variant-preference";
import {
  isProgrammingLanguage,
  PROGRAMMING_LANGUAGE_EVENT,
} from "@/lib/programming-language-preference";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { value: "java", label: "Java" },
  { value: "kotlin", label: "Kotlin" },
  { value: "groovy", label: "Groovy" },
  { value: "python", label: "Python" },
];
const BUILD_TOOLS = [
  { value: "gradle", label: "Gradle" },
  { value: "maven", label: "Maven" },
  { value: "pyronaut", label: "Pyronaut" },
];

function buildToolFor(language: string, current: string) {
  if (language === "python") {
    return "pyronaut";
  }
  return current === "gradle" || current === "maven" ? current : "gradle";
}

/**
 * Site-wide language/build preference for guide links. Persisted, so "Read"
 * on every card opens the preferred variant instead of the Java/Gradle
 * default; guides without an exact match fall back per `matchGuideVariant`.
 *
 * Python pairs only with Pyronaut, so picking one selects the other and picking
 * a JVM language or build tool leaves Python/Pyronaut for Java/Gradle.
 */
export function GuideVariantPreferencePicker({
  initialLanguage = DEFAULT_GUIDE_VARIANT_PREFERENCE.language,
}: {
  initialLanguage?: string;
}) {
  const [preference, setPreference] = useState<GuideVariantPreference>({
    ...DEFAULT_GUIDE_VARIANT_PREFERENCE,
    language: isGuideLanguage(initialLanguage)
      ? initialLanguage
      : DEFAULT_GUIDE_VARIANT_PREFERENCE.language,
  });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // A choice made before this island hydrated (a variant link, the header
    // menu) is newer than the shared link's query, so it wins.
    const alreadyChosen = guideVariantPreferenceSavedSincePageLoad();
    const stored = alreadyChosen
      ? readSavedGuideVariantPreference()
      : readGuideVariantPreference();
    if (stored) {
      setPreference(normalizeGuidePreference(stored));
    }
    // A shared link such as `?lang=python&build=pyronaut&config-format=toml`
    // becomes the saved preference, so it is still selected without the query.
    const query = readCodePreferenceQuery();
    if (!alreadyChosen && stored && (query.language || query.buildTool)) {
      const saved = normalizeGuidePreference(stored);
      // Also writes the shared language cookie the docs snippets read.
      saveGuideVariantPreference(saved);
    }
    if (isConfigFormat(query.configFormat)) {
      saveConfigFormatPreference(query.configFormat);
    }
    setHydrated(true);

    function onPreferenceChange(event: Event) {
      const detail = (event as CustomEvent<GuideVariantPreference>).detail;
      if (detail) {
        setPreference(detail);
      }
    }

    // When the navbar language selector changes, update the guide picker to
    // match. We listen here (inside the component) rather than relying on the
    // guide-variant-persistence.ts bridge script because that script is only
    // bundled into the guide reader page ([slug].astro), NOT the catalog page
    // (index.astro) where this picker is rendered.
    function onGlobalLanguageChange(event: Event) {
      const detail = (event as CustomEvent<{ language?: string }>).detail;
      const language = detail?.language;
      if (!language || !isProgrammingLanguage(language)) {
        return;
      }
      const guideLanguage = isGuideLanguage(language) ? language : "java";
      setPreference((current) => {
        // Guard: if the guide picker itself fired this event, the preference
        // is already correct — skip the redundant write.
        if (current.language === guideLanguage) {
          return current;
        }
        const next = {
          language: guideLanguage,
          buildTool: buildToolFor(guideLanguage, current.buildTool),
        };
        // Persist outside the updater to avoid double-call in Strict Mode.
        // schedule as a microtask so the state update completes first.
        Promise.resolve().then(() =>
          saveGuideVariantPreference(next, { notify: false }),
        );
        return next;
      });
    }

    function onGlobalBuildToolChange(event: Event) {
      const detail = (event as CustomEvent<{ buildTool?: string }>).detail;
      const buildTool = detail?.buildTool;
      if (buildTool !== "gradle" && buildTool !== "maven") {
        return;
      }
      setPreference((current) => {
        if (current.buildTool === buildTool) {
          return current;
        }
        const next = {
          language: current.language === "python" ? "java" : current.language,
          buildTool,
        };
        Promise.resolve().then(() =>
          saveGuideVariantPreference(next, { notify: false }),
        );
        return next;
      });
    }

    window.addEventListener(GUIDE_VARIANT_PREFERENCE_EVENT, onPreferenceChange);
    window.addEventListener(PROGRAMMING_LANGUAGE_EVENT, onGlobalLanguageChange);
    window.addEventListener(
      "micronaut-web-build-tool-change",
      onGlobalBuildToolChange,
    );
    return () => {
      window.removeEventListener(
        GUIDE_VARIANT_PREFERENCE_EVENT,
        onPreferenceChange,
      );
      window.removeEventListener(
        PROGRAMMING_LANGUAGE_EVENT,
        onGlobalLanguageChange,
      );
      window.removeEventListener(
        "micronaut-web-build-tool-change",
        onGlobalBuildToolChange,
      );
    };
  }, []);

  function update(next: Partial<GuideVariantPreference>) {
    const chosen = { ...preference, ...next };
    // An explicit pick replaces a shared link's ?lang=/?build=.
    dropConflictingCodeQuery(chosen.language, true);
    saveGuideVariantPreference(chosen);
  }

  function selectBuildTool(buildTool: string) {
    const python = buildTool === "pyronaut";
    update({
      buildTool,
      language: python
        ? "python"
        : preference.language === "python"
          ? "java"
          : preference.language,
    });
  }

  function selectLanguage(language: string) {
    // Saving also writes and announces the shared language, so the header
    // menu and docs snippets follow this choice.
    update({
      language,
      buildTool: buildToolFor(language, preference.buildTool),
    });
  }

  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2",
        !hydrated && "invisible",
      )}
    >
      <ButtonGroup aria-label="Preferred guide language">
        {LANGUAGES.map((language) => (
          <Button
            key={language.value}
            size="sm"
            variant={
              preference.language === language.value ? "default" : "outline"
            }
            aria-pressed={preference.language === language.value}
            onClick={() => selectLanguage(language.value)}
          >
            {language.label}
          </Button>
        ))}
      </ButtonGroup>
      <ButtonGroup aria-label="Preferred guide build tool">
        {BUILD_TOOLS.map((buildTool) => (
          <Button
            key={buildTool.value}
            size="sm"
            variant={
              preference.buildTool === buildTool.value ? "default" : "outline"
            }
            aria-pressed={preference.buildTool === buildTool.value}
            onClick={() => selectBuildTool(buildTool.value)}
          >
            {buildTool.label}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  );
}
