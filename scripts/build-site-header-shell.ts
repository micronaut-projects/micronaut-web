import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "vite";

import {
  deploymentDefines,
  resolveDeploymentSettings,
  type DeploySurface,
} from "../src/lib/deployment-defaults.ts";
import { parseArgs, stringArg } from "./shared/cli.ts";

const projectDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const deploySurface = (process.env.MICRONAUT_DEPLOY_SURFACE ||
  "all") as DeploySurface;
// `--out-dir` builds the shell for any surface into that directory. The docs
// and guides static previews use it to serve this commit's header shell in
// place of the one deployed with the main site.
const outDir = stringArg(parseArgs(process.argv.slice(2)).outDir);

if (outDir) {
  await buildSiteHeaderShell(path.resolve(projectDirectory, outDir));
} else if (deploySurface === "all" || deploySurface === "main") {
  await buildSiteHeaderShell();
} else {
  console.log(
    `Skipping shared site header shell for ${deploySurface} surface.`,
  );
}

async function buildSiteHeaderShell(
  distDirectory = path.join(projectDirectory, "dist", "shell"),
): Promise<void> {
  await fs.mkdir(distDirectory, { recursive: true });

  await build({
    base: process.env.ASTRO_BASE || "/",
    configFile: false,
    define: siteHeaderDefines(),
    logLevel: "error",
    resolve: {
      alias: {
        "@": path.join(projectDirectory, "src"),
      },
    },
    build: {
      emptyOutDir: false,
      lib: {
        entry: path.join(
          projectDirectory,
          "src",
          "components",
          "web",
          "site-header-shell.tsx",
        ),
        fileName: () => "site-header.js",
        formats: ["es"],
      },
      outDir: distDirectory,
      rollupOptions: {
        onwarn(warning, warn) {
          if (
            warning.code === "MODULE_LEVEL_DIRECTIVE" &&
            warning.message.includes('"use client"')
          ) {
            return;
          }
          warn(warning);
        },
        output: {
          assetFileNames: (assetInfo) =>
            assetInfo.name?.endsWith(".css")
              ? "site-header.css"
              : "[name][extname]",
        },
      },
      sourcemap: false,
    },
  });
}

function siteHeaderDefines(): Record<string, string> {
  return {
    ...deploymentDefines(resolveDeploymentSettings(process.env), process.env),
    "process.env.NODE_ENV": JSON.stringify("production"),
  };
}
