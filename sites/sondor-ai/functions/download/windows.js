// sondor.ai/download/windows -> the Windows installer on the newest release.
//
// Every release in the public tloganhart/sondor-releases repository carries a
// copy of the signed installer under one fixed name, Sondor-Setup.exe
// (sondor-app, electron/scripts/release.js). GitHub's releases/latest/download
// address therefore always reaches the newest one, and this only has to point
// there: no lookup, no outside request, nothing cached.
//
// A release published without that asset breaks this address.

const ALLOWED_METHODS = "GET, HEAD";

export const INSTALLER_URL = "https://github.com/tloganhart/sondor-releases/releases/latest/download/Sondor-Setup.exe";

export function onRequest({ request }) {
  // Checked here for the same reason as functions/verify/[id].js: an unexported
  // method would fall through to the static asset handler.
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.\n", {
      status: 405,
      headers: { allow: ALLOWED_METHODS, "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  // no-store so a browser asks again if where this points ever changes.
  return new Response(null, { status: 302, headers: { location: INSTALLER_URL, "cache-control": "no-store" } });
}
