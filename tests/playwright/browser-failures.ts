import type { Frame, Page, Request } from "@playwright/test";

/**
 * Collects page errors and failed script loads for a test to assert empty.
 */
export function collectBrowserFailures(page: Page): string[] {
  const failures: string[] = [];
  // Frames with a document navigation requested but not yet committed.
  const navigatingFrames = new Set<Frame>();

  page.on("request", (request) => {
    if (request.isNavigationRequest()) {
      navigatingFrames.add(request.frame());
    }
  });
  page.on("framenavigated", (frame) => {
    navigatingFrames.delete(frame);
  });
  page.on("pageerror", (error) => {
    failures.push(`page error: ${error.message}`);
  });
  page.on("requestfailed", (request) => {
    if (request.isNavigationRequest()) {
      navigatingFrames.delete(request.frame());
      return;
    }
    if (
      request.resourceType() === "script" &&
      !isAbortedByNavigation(request)
    ) {
      failures.push(
        `script request failed: ${request.url()} ${request.failure()?.errorText || ""}`.trim(),
      );
    }
  });
  page.on("response", (response) => {
    if (
      response.request().resourceType() === "script" &&
      response.status() >= 400
    ) {
      failures.push(
        `script response failed: ${response.url()} ${response.status()}`,
      );
    }
  });
  return failures;

  // Chromium cancels a document's in-flight module scripts when the page
  // closes or another document replaces it (a redirect such as a guide's
  // `?lang=` variant switch, a reload, or a Vite dependency re-optimisation).
  // Playwright 1.65 (Chromium 158+) reports those as `net::ERR_ABORTED` just
  // before `framenavigated`. Only such aborts are ignored: any other error, or
  // an abort while the frame's document is staying put, is still a failure.
  function isAbortedByNavigation(request: Request): boolean {
    return (
      request.failure()?.errorText === "net::ERR_ABORTED" &&
      (page.isClosed() || navigatingFrames.has(request.frame()))
    );
  }
}
