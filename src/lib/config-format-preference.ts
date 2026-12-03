import {
  readSharedPreferenceCookie,
  writeSharedPreferenceCookie,
} from "@/lib/shared-preference-cookie";

/** Configuration snippet tabs, named as the docs snippet templates name them. */
const CONFIG_FORMATS = [
  "properties",
  "yaml",
  "toml",
  "groovy-config",
  "hocon",
  "json-config",
];

const CONFIG_FORMAT_COOKIE_NAME = "micronaut-config-format";

export function isConfigFormat(value: unknown): value is string {
  return CONFIG_FORMATS.includes(value as string);
}

export function readConfigFormatCookiePreference(): string | undefined {
  const value = readSharedPreferenceCookie(CONFIG_FORMAT_COOKIE_NAME);
  return isConfigFormat(value) ? value : undefined;
}

/** Shared with the other subdomains the same way as the build-tool cookie. */
export function saveConfigFormatPreference(configFormat: string): void {
  writeSharedPreferenceCookie(CONFIG_FORMAT_COOKIE_NAME, configFormat);
}
