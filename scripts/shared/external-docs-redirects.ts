import { promises as fs } from "node:fs";
import path from "node:path";

import { docsProjectExternalUrl } from "../../src/lib/content-catalog.ts";
import { resolveDeploymentSettings } from "../../src/lib/deployment-defaults.ts";
import {
  deployedPageUrl,
  surfaceRootsFor,
} from "../../src/lib/surface-path-rules.ts";
import { shouldBuildDocsRoutes } from "../../src/lib/surface-routes.ts";

type ExternalDocsProject = {
  slug: string;
  externalUrl?: string;
};

/**
 * A docs project whose guide is published elsewhere has no page on this site,
 * but its old `/docs/<slug>/` URL must keep working: the build emits the
 * shared `noindex` redirect stub there, which the sitemap leaves out. Returns
 * a description of every project for which the built `dist` breaks that.
 *
 * `env` is the environment the build ran with (`process.env` for the
 * post-build check), so the expected guide URL and sitemap route are the ones
 * that build produced: Platform's guide follows the docs root, and the route
 * carries the Astro base and docs root.
 *
 * Only surfaces that build docs project routes are checked. The main and
 * guides surfaces still write `docs/` (the docs index and configuration
 * reference) but no `/docs/<slug>/` pages, so the directory alone says nothing.
 */
export async function externalDocsRedirectProblems(
  distDirectory: string,
  projects: ExternalDocsProject[],
  env: Record<string, string | undefined>,
): Promise<string[]> {
  const settings = resolveDeploymentSettings(env);
  if (!shouldBuildDocsRoutes(settings.deploySurface)) {
    return [];
  }
  const roots = surfaceRootsFor(settings);
  const docsDirectory = path.join(distDirectory, "docs");
  const sitemapPathnames = await readSitemapPathnames(distDirectory);
  const problems: string[] = [];
  for (const project of projects) {
    const guideUrl = docsProjectExternalUrl(project, roots.docsRoot);
    if (!guideUrl) {
      continue;
    }
    const route = `/docs/${project.slug}/`;
    const file = path.join(docsDirectory, project.slug, "index.html");
    let stub: string;
    try {
      stub = await fs.readFile(file, "utf8");
    } catch {
      problems.push(`${route} was not built`);
      continue;
    }
    if (!/<meta name="robots" content="noindex" \/>/.test(stub)) {
      problems.push(`${route} is not a noindex redirect stub`);
    }
    const destination = redirectDestination(stub);
    if (destination !== guideUrl) {
      problems.push(
        destination
          ? `${route} redirects to ${destination} instead of ${guideUrl}`
          : `${route} does not redirect to ${guideUrl}`,
      );
    }
    const deployedPathname = new URL(
      deployedPageUrl({
        deploySurface: settings.deploySurface,
        path: route,
        roots,
        base: env.ASTRO_BASE || "/",
        site: settings.site,
      }),
    ).pathname;
    if (sitemapPathnames.has(deployedPathname)) {
      problems.push(`${route} is listed in the sitemap as ${deployedPathname}`);
    }
  }
  return problems;
}

/** The target of the stub's `location.replace(...)`, as the browser reads it. */
function redirectDestination(stub: string): string | undefined {
  const literal = /location\.replace\(("(?:[^"\\]|\\.)*")/.exec(stub)?.[1];
  if (!literal) {
    return undefined;
  }
  try {
    return JSON.parse(literal);
  } catch {
    return undefined;
  }
}

async function readSitemapPathnames(
  distDirectory: string,
): Promise<Set<string>> {
  let files: string[];
  try {
    files = (await fs.readdir(distDirectory)).filter((file) =>
      /^sitemap-\d+\.xml$/.test(file),
    );
  } catch {
    return new Set();
  }
  const contents = await Promise.all(
    files.map((file) => fs.readFile(path.join(distDirectory, file), "utf8")),
  );
  const pathnames = new Set<string>();
  for (const content of contents) {
    for (const [, loc] of content.matchAll(/<loc>([^<]*)<\/loc>/g)) {
      try {
        pathnames.add(new URL(decodeXml(loc.trim())).pathname);
      } catch {
        // A malformed entry is the sitemap generator's problem, not a stub.
      }
    }
  }
  return pathnames;
}

function decodeXml(value: string): string {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}
