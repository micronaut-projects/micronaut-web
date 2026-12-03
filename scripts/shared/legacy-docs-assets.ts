import { promises as fs } from "node:fs";
import path from "node:path";

import { legacyDocsAssets } from "../../src/lib/legacy-docs-assets.ts";

/**
 * Fails unless every file in `legacyDocsAssets` sits under `docsDirectory`
 * with the same bytes as its source. `build-surface.ts` runs this against the
 * pruned docs artifact, so an endpoint that stops emitting a file fails the
 * docs build instead of shipping another 404.
 */
export async function assertLegacyDocsAssets({
  docsDirectory,
  projectDirectory,
}: {
  docsDirectory: string;
  projectDirectory: string;
}): Promise<void> {
  const problems: string[] = [];
  for (const asset of legacyDocsAssets) {
    const builtFile = path.join(docsDirectory, ...asset.path.split("/"));
    const built = await readIfExists(builtFile);
    if (!built) {
      problems.push(`- ${asset.path} is missing from ${docsDirectory}`);
      continue;
    }
    const source = await fs.readFile(path.join(projectDirectory, asset.source));
    if (!built.equals(source)) {
      problems.push(`- ${asset.path} does not match ${asset.source}`);
    }
  }
  if (problems.length) {
    throw new Error(
      ["Legacy docs assets are not published correctly:", ...problems].join(
        "\n",
      ),
    );
  }
}

/**
 * Fails unless every file in `legacyDocsAssets` exists under `docsDirectory`.
 * Publishing `/latest` replaces it with redirect stubs plus these files, so a
 * missing one would leave a 404 where shipped releases expect an image.
 */
export async function requireLegacyDocsAssets(
  docsDirectory: string,
): Promise<void> {
  const missing: string[] = [];
  for (const asset of legacyDocsAssets) {
    if (
      !(await readIfExists(path.join(docsDirectory, ...asset.path.split("/"))))
    ) {
      missing.push(asset.path);
    }
  }
  if (missing.length) {
    throw new Error(
      `Cannot publish /latest: ${docsDirectory} is missing ${missing.join(", ")}, which shipped releases link under /latest/.`,
    );
  }
}

async function readIfExists(file: string): Promise<Buffer | undefined> {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}
