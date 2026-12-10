// PRE-LAUNCH ONLY. Delete this file at public launch, before the sondor.app/privacy
// forward is pointed at sondor.ai/privacy.
//
// On sondor.ai and www.sondor.ai, every marketing page goes to the beta site for
// now, with a 302, exactly as public/_redirects did until prompt 217. Any other host
// (sondor-website.pages.dev and its preview hosts) serves the site normally, so the
// new site can be seen there before launch.
//
// /verify/<id> and /download/windows are never redirected: they are not in the list
// below, so they pass straight through to their own Functions
// (functions/verify/[id].js and functions/download/windows.js), which are unchanged.

const REDIRECT_HOSTS = new Set(["sondor.ai", "www.sondor.ai"]);

// Page -> target. Each page is matched as written, with ".html", and with a trailing slash.
const PAGES = {
  "/": "https://beta.sondor.ai/",
  "/index": "https://beta.sondor.ai/",
  "/how-it-works": "https://beta.sondor.ai/",
  "/pricing": "https://beta.sondor.ai/",
  "/about": "https://beta.sondor.ai/",
  "/questions": "https://beta.sondor.ai/",
  "/download": "https://beta.sondor.ai/",
  "/terms": "https://beta.sondor.ai/terms",
  "/privacy": "https://beta.sondor.ai/privacy",
};

/** The page a path names, or null: "/pricing", "/pricing.html" and "/pricing/" all name "/pricing". */
export function pageFor(pathname) {
  if (pathname === "/") return "/";
  const bare = pathname.replace(/\/$/, "").replace(/\.html$/, "");
  return Object.prototype.hasOwnProperty.call(PAGES, bare) ? bare : null;
}

/** Where a request goes, or null to serve it normally. */
export function redirectTarget(url) {
  if (!REDIRECT_HOSTS.has(url.hostname)) return null;
  const page = pageFor(url.pathname);
  return page ? PAGES[page] : null;
}

export async function onRequest({ request, next }) {
  const target = redirectTarget(new URL(request.url));
  if (!target) return next();
  return new Response(null, { status: 302, headers: { location: target } });
}
