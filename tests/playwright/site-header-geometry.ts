import { expect, type Locator, type Page } from "@playwright/test";

/**
 * The geometry every surface's top header must render at a 1280px desktop
 * viewport. Main-site, docs, and guides pages each assert the same numbers, so
 * moving between micronaut.io, docs.micronaut.io, and guides.micronaut.io never
 * makes the header jump (issue #266).
 */
const desktopHeaderGeometry = {
  viewport: { width: 1280, height: 900 },
  bar: { x: 80, width: 1120, height: 64 },
  logo: { x: 80, width: 192, height: 52 },
  navLink: { height: 32, fontSize: "14.08px" },
  search: { height: 36 },
};

export async function expectSharedDesktopHeaderGeometry(
  page: Page,
  path: string,
): Promise<void> {
  await page.setViewportSize(desktopHeaderGeometry.viewport);
  await page.goto(path);

  const header = page.locator("header").first();
  const bar = header.locator(":scope > div");
  const logo = header.locator('a[aria-label="Micronaut home"]');
  const navLink = header.locator("nav a").first();
  const search = header.getByRole("button", { name: /search/i }).first();

  await expect(navLink).toBeVisible();
  await expect(navLink).toHaveCSS(
    "font-size",
    desktopHeaderGeometry.navLink.fontSize,
  );
  expect(await box(bar), `header bar on ${path}`).toEqual(
    desktopHeaderGeometry.bar,
  );
  expect(await box(logo), `header logo on ${path}`).toEqual(
    desktopHeaderGeometry.logo,
  );
  expect((await navLink.boundingBox())?.height).toBe(
    desktopHeaderGeometry.navLink.height,
  );
  expect((await search.boundingBox())?.height).toBe(
    desktopHeaderGeometry.search.height,
  );
}

async function box(
  locator: Locator,
): Promise<{ x: number; width: number; height: number } | undefined> {
  const rect = await locator.boundingBox();
  return rect
    ? {
        x: Math.round(rect.x),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      }
    : undefined;
}
