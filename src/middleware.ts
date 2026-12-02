import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import keptJson from "./data/kept.json";
import { siteConfig } from "../site.config";

/**
 * Crawler log. Pages are prerendered and served from Vercel's CDN, so no
 * server log ever sees Googlebot, and crawlers don't run the JS beacon.
 * This middleware spots crawler user agents on every request and hands the
 * hit to /api/crawl (after the response, via waitUntil — zero added
 * latency for the crawler, nothing at all for people).
 */

const CRAWLER =
  /googlebot|google-inspectiontool|storebot-google|adsbot-google|mediapartners-google|google-extended|googleother|bingbot|adidxbot|applebot|duckduckbot|yandex|baiduspider|gptbot|oai-searchbot|chatgpt-user|claudebot|perplexitybot|ccbot|meta-externalagent|ahrefsbot|semrushbot/i;

/** /admin is gated by HTTP Basic auth: user "admin", password ADMIN_PASSWORD. */
function adminAllowed(req: NextRequest): boolean {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return false;
  const h = req.headers.get("authorization") ?? "";
  if (!h.startsWith("Basic ")) return false;
  try {
    const raw = atob(h.slice(6));
    const at = raw.indexOf(":");
    return raw.slice(0, at) === "admin" && raw.slice(at + 1) === pass;
  } catch {
    return false;
  }
}

/**
 * Pages removed 12/2026 (client request) keep their visitors and their
 * Google credit: each old URL 301s to the closest page that still exists.
 *   /{state}/schools[/district]      → /{state}
 *   /{state}/{city}/{zip}            → /{state}/{city}
 *   /{state}/{rural county}[/town]   → /{state}
 *   /{state}/{county}/{small town}   → /{state}/{county}
 * Only URLs that really existed redirect; anything else still 404s.
 */
type Kept = { counties: Record<string, string[]>; goneCounties: string[]; goneTowns: Record<string, string[]> };
const KEPT = keptJson as Record<string, Kept>;
const GONE_COUNTIES: Record<string, Set<string>> = {};
const GONE_TOWNS: Record<string, Set<string>> = {};
const CITIES: Record<string, Set<string>> = {};
for (const [state, k] of Object.entries(KEPT)) {
  GONE_COUNTIES[state] = new Set(k.goneCounties);
  for (const [county, towns] of Object.entries(k.goneTowns)) GONE_TOWNS[`${state}/${county}`] = new Set(towns);
  CITIES[state] = new Set(siteConfig.states[state as keyof typeof siteConfig.states].cities.map((c) => c.slug));
}

function removedPageTarget(pathname: string): string | null {
  const [state, a, b, ...rest] = pathname.replace(/^\/+|\/+$/g, "").split("/");
  if (!a || !(state in KEPT)) return null;
  if (a === "schools") return rest.length ? null : `/${state}`;
  if (rest.length) return null;
  if (CITIES[state].has(a)) return b && /^\d{5}$/.test(b) ? `/${state}/${a}` : null;
  if (GONE_COUNTIES[state].has(a)) return `/${state}`;
  if (b && GONE_TOWNS[`${state}/${a}`]?.has(b)) return `/${state}/${a}`;
  return null;
}

export function middleware(req: NextRequest, event: NextFetchEvent) {
  const target = removedPageTarget(req.nextUrl.pathname);
  if (target) return NextResponse.redirect(new URL(target, req.url), 301);
  if (req.nextUrl.pathname.startsWith("/admin") && !adminAllowed(req)) {
    return new NextResponse("Authentication required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Sunbird admin", charset="UTF-8"', "X-Robots-Tag": "noindex" },
    });
  }
  const ua = req.headers.get("user-agent") ?? "";
  const key = process.env.TRAFFIC_SALT;
  if (key && CRAWLER.test(ua)) {
    event.waitUntil(
      fetch(new URL("/api/crawl", req.url), {
        method: "POST",
        headers: { "content-type": "application/json", "x-crawl-key": key },
        body: JSON.stringify({
          p: req.nextUrl.pathname + (req.nextUrl.search || ""),
          ua,
          ip:
            req.headers.get("x-real-ip") ??
            req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
            null,
          country: req.headers.get("x-vercel-ip-country"),
          region: req.headers.get("x-vercel-ip-country-region"),
        }),
      }).catch(() => {})
    );
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next internals and our own API routes — sitemaps,
  // robots.txt and images included, since crawlers fetch those too.
  matcher: ["/((?!_next/|api/).*)"],
};
