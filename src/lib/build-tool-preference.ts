import {
  readSharedPreferenceCookie,
  sharedPreferenceCookie,
  writeSharedPreferenceCookie,
} from "./shared-preference-cookie.ts";

export type BuildTool = "gradle" | "maven";

export const BUILD_TOOLS: readonly BuildTool[] = ["gradle", "maven"];

export const BUILD_TOOL_LABELS: Record<BuildTool, string> = {
  gradle: "Gradle",
  maven: "Maven",
};

export const DEFAULT_BUILD_TOOL: BuildTool = "gradle";
export const BUILD_TOOL_COOKIE_NAME = "micronaut-build-tool";
export const BUILD_TOOL_EVENT = "micronaut-web-build-tool-change";

export function isBuildTool(value: unknown): value is BuildTool {
  return value === "gradle" || value === "maven";
}

/** Shared across the micronaut.io surfaces; see `sharedPreferenceCookie`. */
export function buildToolCookie(
  buildTool: BuildTool,
  hostname: string,
): string {
  return sharedPreferenceCookie(BUILD_TOOL_COOKIE_NAME, buildTool, hostname);
}

export function readBuildToolPreference(): BuildTool {
  return readBuildToolCookiePreference() ?? DEFAULT_BUILD_TOOL;
}

export function readBuildToolCookiePreference(): BuildTool | undefined {
  const value = readSharedPreferenceCookie(BUILD_TOOL_COOKIE_NAME);
  return isBuildTool(value) ? value : undefined;
}

export function saveBuildToolPreference(buildTool: BuildTool): void {
  persistBuildToolPreference(buildTool);
  notifyBuildToolChange(buildTool);
}

/** Stores without notifying; see `persistProgrammingLanguagePreference`. */
export function persistBuildToolPreference(buildTool: BuildTool): void {
  writeSharedPreferenceCookie(BUILD_TOOL_COOKIE_NAME, buildTool);
}

export function notifyBuildToolChange(buildTool: BuildTool): void {
  window.dispatchEvent(
    new CustomEvent<{ buildTool: BuildTool }>(BUILD_TOOL_EVENT, {
      detail: { buildTool },
    }),
  );
}
