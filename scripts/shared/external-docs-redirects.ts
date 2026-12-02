import { promises as fs } from "node:fs";
import path from "node:path";

import type { DeploySurface } from "../../src/lib/deployment-defaults.ts";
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
 * Only surfaces that build docs project routes are checked. The main and
 * guides surfaces still write `docs/` (the docs index and configuration
 * reference) but no `/docs/<slug>/` pages, so the directory alone says nothing.
 */
export async function externalDocsRedirectProblems(
  distDirectory: string,
  projects: ExternalDocsProject[],
  surface: DeploySurface,
): Promise<string[]> {
  if (!shouldBuildDocsRoutes(surface)) {
    return [];
  }
  const docsDirectory = path.join(distDirectory, "docs");
  const sitemap = await readSitemaps(distDirectory);
  const problems: string[] = [];
  for (const project of projects) {
    if (!project.externalUrl) {
      continue;
    }
    const file = path.join(docsDirectory, project.slug, "index.html");
    let stub: string;
    try {
      stub = await fs.readFile(file, "utf8");
    } catch {
      problems.push(`/docs/${project.slug}/ was not built`);
      continue;
    }
    if (!/<meta name="robots" content="noindex" \/>/.test(stub)) {
      problems.push(`/docs/${project.slug}/ is not a noindex redirect stub`);
    }
    if (!/location\.replace\("https?:\/\//.test(stub)) {
      problems.push(
        `/docs/${project.slug}/ does not redirect to its published guide`,
      );
    }
    if (new RegExp(`/${project.slug}/</loc>`).test(sitemap)) {
      problems.push(`/docs/${project.slug}/ is listed in the sitemap`);
    }
  }
  return problems;
}

async function readSitemaps(distDirectory: string): Promise<string> {
  const files = (await fs.readdir(distDirectory)).filter((file) =>
    /^sitemap-\d+\.xml$/.test(file),
  );
  const contents = await Promise.all(
    files.map((file) => fs.readFile(path.join(distDirectory, file), "utf8")),
  );
  return contents.join("\n");
}
