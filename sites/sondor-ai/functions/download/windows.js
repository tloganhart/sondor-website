// sondor.ai/download/windows -> the Windows installer on the newest release.
//
// ONE ADDRESS THAT NEVER CHANGES. The installer's file name carries its version
// (Sondor-Setup-1.0.14.exe, from electron/package.json's nsis artifactName in
// sondor-app), so GitHub's own releases/latest/download/<name> address would go
// stale with every release. This looks the newest release up and answers with a
// temporary redirect to its .exe, so neither the website nor the app needs a
// change when a new version ships. The releases are public, in
// tloganhart/sondor-releases, where electron-updater reads them too.
//
// FAILS OPEN TO THE RELEASE PAGE. If GitHub cannot be reached, refuses the
// lookup, or the newest release carries no .exe, the visitor goes to that page,
// where the installer is listed by hand, rather than to an error.
//
// The lookup is kept at the edge for 10 minutes: GitHub limits unauthenticated
// calls per address, and a release is a rare event. Only a lookup that found an
// installer is kept, so a failure is retried by the next visit.

const ALLOWED_METHODS = "GET, HEAD";

export const LATEST_RELEASE_API = "https://api.github.com/repos/tloganhart/sondor-releases/releases/latest";
export const LATEST_RELEASE_PAGE = "https://github.com/tloganhart/sondor-releases/releases/latest";
/** Every installer address this will send anyone to starts with this. */
const DOWNLOAD_PREFIX = "https://github.com/tloganhart/sondor-releases/releases/download/";

export const CACHE_SECONDS = 600;
/** Never fetched: only the name the found address is stored under. */
const CACHE_KEY = "https://sondor.ai/__cache/windows-installer";
const LOOKUP_TIMEOUT_MS = 5_000;

/** The installer's address in a release, or null. */
export function installerUrl(release) {
  const asset = (release?.assets ?? []).find(
    (a) =>
      typeof a?.name === "string" &&
      a.name.toLowerCase().endsWith(".exe") &&
      typeof a.browser_download_url === "string" &&
      a.browser_download_url.startsWith(DOWNLOAD_PREFIX)
  );
  return asset ? asset.browser_download_url : null;
}

async function lookUp() {
  const response = await fetch(LATEST_RELEASE_API, {
    // GitHub refuses a request with no User-Agent. A generic name: nothing
    // about the visitor is sent.
    headers: { accept: "application/vnd.github+json", "user-agent": "sondor-download" },
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  return installerUrl(await response.json());
}

// The cache is a convenience: a runtime without it, or one that errors, still
// answers the request.
async function readCache(cache) {
  try {
    const hit = await cache?.match(CACHE_KEY);
    return hit ? await hit.text() : null;
  } catch {
    return null;
  }
}

async function writeCache(cache, url) {
  try {
    await cache?.put(CACHE_KEY, new Response(url, { headers: { "cache-control": `public, max-age=${CACHE_SECONDS}` } }));
  } catch {
    // Looked up again next time.
  }
}

function redirect(location) {
  // The browser is told not to keep it: each visit asks again, and the edge
  // copy above is what saves the lookup.
  return new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });
}

export async function onRequest({ request, waitUntil }) {
  // Checked here for the same reason as functions/verify/[id].js: an unexported
  // method would fall through to the static asset handler.
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.\n", {
      status: 405,
      headers: { allow: ALLOWED_METHODS, "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const cache = globalThis.caches?.default;
  const cached = await readCache(cache);
  if (cached) return redirect(cached);

  let url = null;
  try {
    url = await lookUp();
  } catch (err) {
    console.error("download/windows: release lookup failed:", err?.message);
  }
  if (!url) return redirect(LATEST_RELEASE_PAGE);

  const stored = writeCache(cache, url);
  if (waitUntil) waitUntil(stored);
  else await stored;
  return redirect(url);
}
