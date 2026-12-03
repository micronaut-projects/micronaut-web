import {
  readSharedPreferenceCookie,
  sharedPreferenceCookie,
  writeSharedPreferenceCookie,
} from "./shared-preference-cookie.ts";

export type ProgrammingLanguage = "java" | "kotlin" | "groovy" | "python";

export const PROGRAMMING_LANGUAGES: readonly ProgrammingLanguage[] = [
  "java",
  "kotlin",
  "groovy",
  "python",
];

export const PROGRAMMING_LANGUAGE_LABELS: Record<ProgrammingLanguage, string> =
  {
    java: "Java",
    kotlin: "Kotlin",
    groovy: "Groovy",
    python: "Python",
  };

export const DEFAULT_PROGRAMMING_LANGUAGE: ProgrammingLanguage = "java";
export const PROGRAMMING_LANGUAGE_COOKIE_NAME = "micronaut-code-language";
export const PROGRAMMING_LANGUAGE_EVENT = "micronaut-web-language-change";

export function isProgrammingLanguage(
  value: unknown,
): value is ProgrammingLanguage {
  return (
    value === "java" ||
    value === "kotlin" ||
    value === "groovy" ||
    value === "python"
  );
}

/**
 * Shared by micronaut.io, docs.micronaut.io and guides.micronaut.io; see
 * `sharedPreferenceCookie`.
 */
export function programmingLanguageCookie(
  language: ProgrammingLanguage,
  hostname: string,
): string {
  return sharedPreferenceCookie(
    PROGRAMMING_LANGUAGE_COOKIE_NAME,
    language,
    hostname,
  );
}

export function readProgrammingLanguagePreference(): ProgrammingLanguage {
  return (
    readProgrammingLanguageCookiePreference() ?? DEFAULT_PROGRAMMING_LANGUAGE
  );
}

export function readProgrammingLanguageCookiePreference():
  ProgrammingLanguage | undefined {
  const value = readSharedPreferenceCookie(PROGRAMMING_LANGUAGE_COOKIE_NAME);
  return isProgrammingLanguage(value) ? value : undefined;
}

/**
 * Saves the site-wide language, used by the header language menu, docs
 * snippet tabs and guide variants. The root `data-code-language` attribute,
 * first set by the layout's head script, picks the header menu's icon in CSS,
 * so the menu shows the saved language before it hydrates.
 */
export function saveProgrammingLanguagePreference(
  language: ProgrammingLanguage,
): void {
  persistProgrammingLanguagePreference(language);
  notifyProgrammingLanguageChange(language);
}

/**
 * Stores the language without telling the page. Persistence and notification
 * are separate so a listener that stores a derived preference never re-fires
 * the event: whether a cookie write sticks (cookies may be disabled) must not
 * decide whether a selection notifies the page once or forever.
 */
export function persistProgrammingLanguagePreference(
  language: ProgrammingLanguage,
): void {
  writeSharedPreferenceCookie(PROGRAMMING_LANGUAGE_COOKIE_NAME, language);
  document.documentElement.dataset.codeLanguage = language;
}

export function notifyProgrammingLanguageChange(
  language: ProgrammingLanguage,
): void {
  window.dispatchEvent(
    new CustomEvent<{ language: ProgrammingLanguage }>(
      PROGRAMMING_LANGUAGE_EVENT,
      { detail: { language } },
    ),
  );
}
