/**
 * Whether a project's `docsSourceFile` is a Maven site descriptor rather than
 * a single AsciiDoc document. The Micronaut Maven Plugin publishes a Maven site
 * whose `src/site/site.xml` lists its pages in navigation order.
 *
 * Kept free of Node imports: the docs pages read it through the reference
 * links as well as the renderer.
 */
export function isMavenSiteDescriptor(
  docsSourceFile: string | undefined,
): boolean {
  return Boolean(docsSourceFile && /(?:^|\/)site\.xml$/.test(docsSourceFile));
}
