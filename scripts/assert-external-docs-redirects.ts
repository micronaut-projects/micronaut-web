import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { externalDocsRedirectProblems } from "./shared/external-docs-redirects.ts";

const projectDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const distDirectory = path.join(projectDirectory, "dist");

// The same catalog `loadDocsProjectCatalog` reads during the build.
const generatedCatalogFile = path.join(
  projectDirectory,
  "src",
  "content",
  "generated-docs",
  "project-catalog.json",
);
const fallbackCatalogFile = path.join(
  projectDirectory,
  "src",
  "data",
  "docs-projects.fixture.json",
);
const catalogFile =
  process.env.MICRONAUT_DOCS_CATALOG_FALLBACK !== "true" &&
  (await exists(generatedCatalogFile))
    ? generatedCatalogFile
    : fallbackCatalogFile;
const catalog = JSON.parse(await fs.readFile(catalogFile, "utf8"));

const problems = await externalDocsRedirectProblems(
  distDirectory,
  catalog.projects,
  // The environment the build ran with: deploy surface, Astro base and docs
  // root decide both the expected guide URL and the sitemap route.
  process.env,
);
if (problems.length > 0) {
  throw new Error(
    [
      "Externally published docs projects need redirect stubs:",
      ...problems.map((problem) => `- ${problem}`),
    ].join("\n"),
  );
}

console.log("Validated external docs project redirects.");

async function exists(file: string): Promise<boolean> {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}
