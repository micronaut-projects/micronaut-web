/**
 * Static files that shipped Micronaut releases link on the docs host as
 * `https://docs.micronaut.io/latest/<path>` — generated reports embed the
 * white logo, for example — so they have to keep resolving there even though
 * the docs no longer carry them.
 *
 * `path` is relative to a docs root: the build publishes each file under the
 * docs root (`src/pages/docs/img/[asset].ts`), `prune-surface.ts` moves it to
 * the line or `/latest` root with the rest of the docs, and
 * `publish-docs-surface.ts` copies it next to the `/latest` redirect stubs,
 * since a redirect page cannot stand in for an image.
 */
export type LegacyDocsAsset = {
  path: string;
  /** Source file, relative to the project directory. */
  source: string;
  contentType: string;
};

export const legacyDocsAssets: readonly LegacyDocsAsset[] = [
  {
    path: "img/micronaut-logo-white.svg",
    source: "public/micronaut-assets/logos/micronaut-horizontal-white.svg",
    contentType: "image/svg+xml",
  },
];
