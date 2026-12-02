# Maven plugin docs

Screenshots of the docs surface rendering the Micronaut Maven Plugin's Maven
site (`micronaut-maven-plugin/src/site`) at `/docs/maven/`, taken from
`micronaut-maven-plugin` v5.1.0 with
`node scripts/render-docs.ts --slugs maven,gradle --sync-sources --strict`
and `npm run build:docs`, at 1280px.

| Screenshot | Shows |
| --- | --- |
| `maven-top-light.png`, `maven-top-dark.png` | The page top: Overview chapter, introduction, sidebar and section rail |
| `maven-snippets-light.png`, `maven-snippets-dark.png` | "2.1 Running in development mode" with its snippet cards and nested section rail |
| `maven-generated-goals-light.png`, `maven-generated-goals-dark.png` | "1.2 Goals", a Maven-generated page linked on the published site |
| `docs-index-light.png`, `docs-index-dark.png` | The docs catalog, where the Maven card now opens this page |
| `old-maven-site.png` | The published Maven site page the content came from, for comparison |

They document the change for review and can be dropped once it is merged.
