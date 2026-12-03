/**
 * Cookies that carry a reader's code preferences (language, build tool,
 * configuration format) across micronaut.io, docs.micronaut.io and
 * guides.micronaut.io. localStorage is per origin, so only a cookie on the
 * registrable parent domain reaches all three.
 */

const ONE_YEAR_SECONDS = 31536000;

/**
 * `micronaut.io` for `docs.micronaut.io`; undefined for single-label hosts
 * such as `localhost` and for IP addresses, where a domain cookie is invalid.
 */
export function sharedPreferenceCookieDomain(
  hostname: string,
): string | undefined {
  const labels = hostname.split(".");
  if (labels.length < 2 || /^\d+$/.test(labels[labels.length - 1])) {
    return undefined;
  }
  return labels.slice(-2).join(".");
}

export function sharedPreferenceCookie(
  name: string,
  value: string,
  hostname: string,
): string {
  const domain = sharedPreferenceCookieDomain(hostname);
  return `${name}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${domain ? `; domain=.${domain}` : ""}`;
}

export function readSharedPreferenceCookie(name: string): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }
  const prefix = `${name}=`;
  return document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length);
}

/**
 * Writes the parent-domain cookie, falling back to a host-only cookie when the
 * browser refuses it: a public-suffix host such as `*.github.io` previews
 * rejects `domain=.github.io`, which would otherwise drop the choice entirely.
 */
export function writeSharedPreferenceCookie(name: string, value: string) {
  try {
    document.cookie = sharedPreferenceCookie(
      name,
      value,
      window.location.hostname,
    );
    if (readSharedPreferenceCookie(name) !== value) {
      document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    }
  } catch {
    // Cookie failure is non-fatal; callers still notify the current page.
  }
}
