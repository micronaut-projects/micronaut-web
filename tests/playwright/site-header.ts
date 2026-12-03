import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Where the docs and guides static previews build this commit's header shell
 * (see the static-preview web server command in `playwright.config.ts`).
 */
export const localSiteHeaderShellDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  ".playwright",
  "site-header-shell",
);

/**
 * A standalone docs or guides build renders the header markup and hydrates it
 * with `shell/site-header.js` from the main site. In a static preview, answer
 * those requests with the shell built from this commit, so the tests exercise
 * this header rather than whichever one is deployed.
 */
export async function useLocalSiteHeaderShell(page: Page): Promise<void> {
  if (process.env.PLAYWRIGHT_STATIC_PREVIEW !== "true") {
    return;
  }
  await page.route(/\/shell\/[^/?#]+(?:[?#].*)?$/, async (route) => {
    const file = path.basename(new URL(route.request().url()).pathname);
    await route.fulfill({
      path: path.join(localSiteHeaderShellDirectory, file),
      headers: { "access-control-allow-origin": "*" },
    });
  });
}

/**
 * Opens the header code language menu once the header is interactive, in
 * either header mode: the Astro island (main site, dev server) or the remote
 * shell (standalone docs and guides), whose markup is inert until it loads.
 */
export async function openCodeLanguageMenu(page: Page): Promise<void> {
  await openSiteHeaderControl(
    page.getByRole("button", { name: /^Code examples language:/ }),
    page.getByRole("menu"),
  );
}

/**
 * Clicks a header control until what it opens shows, since a click on the
 * header before it is interactive opens nothing.
 */
export async function openSiteHeaderControl(
  trigger: Locator,
  opened: Locator,
): Promise<void> {
  await expect(async () => {
    if (!(await opened.isVisible())) {
      await trigger.click();
    }
    await expect(opened).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}
