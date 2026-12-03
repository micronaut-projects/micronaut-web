import type { APIRoute, GetStaticPaths } from "astro";
import { promises as fs } from "node:fs";
import path from "node:path";

import { legacyDocsAssets } from "@/lib/legacy-docs-assets";
import { shouldBuildDocsRoutes } from "@/lib/surface-routes";

const imagePrefix = "img/";

export const getStaticPaths = (() => {
  if (!shouldBuildDocsRoutes()) {
    return [];
  }
  return legacyDocsAssets
    .filter((asset) => asset.path.startsWith(imagePrefix))
    .map((asset) => ({
      params: { asset: asset.path.slice(imagePrefix.length) },
      props: { source: asset.source, contentType: asset.contentType },
    }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { source, contentType } = props as {
    source: string;
    contentType: string;
  };
  const file = await fs.readFile(path.join(process.cwd(), source));
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": contentType },
  });
};
