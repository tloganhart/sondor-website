// sondor.ai/download/windows -> the Windows installer on the newest release.
//
// ONE ADDRESS THAT NEVER CHANGES. The installer's file name carries its version
// (Sondor-Setup-1.0.14.exe, from electron/package.json's nsis artifactName in
// sondor-app), so no fixed releases/latest/download/<name> address survives a
// release. This looks the current name up and answers with a temporary redirect
// to the .exe, so neither the website nor the app needs a change when a new
// version ships. The releases are public, in tloganhart/sondor-releases, where
// electron-updater reads them too.
//
// TWO WAYS TO FIND IT, IN ORDER (prompt 183):
//   1. latest.yml, the file every release publishes for auto-update. It is
//      served from github.com, not from the rate-limited API.
//   2. GitHub's API for the latest release, if latest.yml cannot be used.
//
// FAILS OPEN TO THE RELEASE PAGE. If both fail, the visitor goes to that page,
// where the installer is listed by hand, rather than to an error. Every failure
// is logged with the path it happened on; success logs nothing.
//
// A found address is kept at the edge for 10 minutes: a release is a rare event.
// A failure is never kept, so the next visit retries.

const ALLOWED_METHODS = "GET, HEAD";

export const LATEST_RELEASE_API = "https://api.github.com/repos/tloganhart/sondor-releases/releases/latest";
export const LATEST_RELEASE_PAGE = "https://github.com/tloganhart/sondor-releases/releases/latest";
/** latest.yml and the installer it names are both served under this. */
export const LATEST_DOWNLOAD_PREFIX = "https://github.com/tloganhart/sondor-releases/releases/latest/download/";
export const LATEST_YML = `${LATEST_DOWNLOAD_PREFIX}latest.yml`;
/** The only installer address the API path will send anyone to starts with this. */
const API_DOWNLOAD_PREFIX = "https://github.com/tloganhart/sondor-releases/releases/download/";

export const CACHE_SECONDS = 600;
/** Never fetched: only the name the found address is stored under. */
const CACHE_KEY = "https://sondor.ai/__cache/windows-installer";
const LOOKUP_TIMEOUT_MS = 5_000;

/** A bare file name ending in .exe: no slash, path, query or escape in it. */
const INSTALLER_NAME = /^[A-Za-z0-9][A-Za-z0-9._+-]*\.exe$/i;

/** The value of latest.yml's top-level `path:` line, or null. */
export function installerName(yml) {
  const line = /^path:[ \t]*(.*?)[ \t\r]*$/m.exec(yml);
  if (!line) return null;
  return line[1].replace(/^(['"])(.*)\1$/, "$2") || null;
}

/** The installer's address in an API release, or null. */
export function installerUrl(release) {
  const asset = (release?.assets ?? []).find(
    (a) =>
      typeof a?.name === "string" &&
      a.name.toLowerCase().endsWith(".exe") &&
      typeof a.browser_download_url === "string" &&
      a.browser_download_url.startsWith(API_DOWNLOAD_PREFIX)
  );
  return asset ? asset.browser_download_url : null;
}

// A generic User-Agent (GitHub's API refuses a request with none): nothing
// about the visitor is sent.
async function get(url, accept) {
  const response = await fetch(url, {
    headers: { accept, "user-agent": "sondor-download" },
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

// Each path returns the installer's address or throws, saying why.
async function fromLatestYml() {
  const response = await get(LATEST_YML, "*/*");
  const name = installerName(await response.text());
  if (!name) throw new Error(`no path line in latest.yml (HTTP ${response.status})`);
  if (!INSTALLER_NAME.test(name)) throw new Error(`unusable installer name ${JSON.stringify(name.slice(0, 100))}`);
  return `${LATEST_DOWNLOAD_PREFIX}${name}`;
}

async function fromApi() {
  const response = await get(LATEST_RELEASE_API, "application/vnd.github+json");
  const url = installerUrl(await response.json());
  if (!url) throw new Error(`no .exe on the latest release (HTTP ${response.status})`);
  return url;
}

const PATHS = [
  ["latest.yml", fromLatestYml],
  ["GitHub API", fromApi],
];

async function findInstaller() {
  for (const [label, find] of PATHS) {
    try {
      return await find();
    } catch (err) {
      console.error(`download/windows: ${label} path failed: ${err?.name}: ${err?.message}`);
    }
  }
  return null;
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

  const url = await findInstaller();
  if (!url) return redirect(LATEST_RELEASE_PAGE);

  const stored = writeCache(cache, url);
  if (waitUntil) waitUntil(stored);
  else await stored;
  return redirect(url);
}
