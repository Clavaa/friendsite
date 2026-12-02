import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig, isStateSlug, stateSlugs, type StateSlug } from "../../../../../site.config";
import { getCounty } from "../../../../data/counties";
import { getTown, isDuplicateName, townsByState } from "../../../../data/towns";
import TownView, { townCtx } from "./TownView";
import CityServiceView from "./CityServiceView";
import { CITY_SERVICES, getCityService } from "../../../../lib/metro";
import { brandTitle } from "../../../../lib/seo";
import { localMetaDescription, localTitle } from "../../../../lib/seo";

/**
 * Town pages — /{state}/{county}/{town} — one per Census incorporated
 * place plus census-designated places of 250+ people (src/data/towns.ts). The ten places that already
 * have first-class city pages at /{state}/{city} are excluded here and
 * 301-redirected in next.config.ts instead. CDPs under 250 people get no
 * page; the county page names them in its "every community" line.
 */

interface Params {
  state: string;
  slug: string;
  town: string;
}

export function generateStaticParams(): Params[] {
  return stateSlugs.flatMap((state) => [
    ...townsByState[state].towns.map((t) => ({
      state,
      slug: t.county,
      town: t.slug,
    })),
    // Big-city layer: city×service pages under each team city. (ZIP area
    // pages were removed 12/2026; their URLs 301 to the city page.)
    ...siteConfig.states[state].cities.flatMap((c) =>
      CITY_SERVICES.map((svc) => ({ state, slug: c.slug, town: svc.slug }))
    ),
  ]);
}

/** /{state}/{city}/{service} — the big-city layer (src/lib/metro.ts). */
function resolveCity(params: Params) {
  if (!isStateSlug(params.state)) return null;
  const stateSlug = params.state;
  const city = siteConfig.states[stateSlug].cities.find((c) => c.slug === params.slug);
  if (!city) return null;
  const c = { name: city.name, slug: city.slug };
  const svc = getCityService(params.town);
  return svc ? { kind: "service" as const, stateSlug, city: c, svc } : null;
}

export const dynamicParams = false;

function resolve(params: Params) {
  if (!isStateSlug(params.state)) return null;
  const county = getCounty(params.state, params.slug);
  if (!county) return null;
  const town = getTown(params.state, params.slug, params.town);
  if (!town) return null;
  return { stateSlug: params.state, county, town };
}

/**
 * Rotating meta-description templates. The template is picked
 * deterministically per town; town + county + population interpolation
 * keeps every description unique across the ~740 town pages.
 */
function townDescription(
  name: string,
  abbr: string,
  countyFull: string,
  pop: string,
  seed: number
): string {
  const templates = [
    `In-home and telehealth ABA therapy for families in ${name}, ${abbr} — a ${countyFull} community of about ${pop} people. Free benefit check, plain-English answers.`,
    `BCBA-led ABA therapy that comes to ${name}, ${abbr} (pop. ${pop}, ${countyFull}). In-home sessions, telehealth support, and a free insurance benefit check.`,
    `ABA therapy for children in ${name}, ${abbr}, home to about ${pop} people in ${countyFull}. Sessions at your kitchen table, benefits verified free.`,
    `Serving ${name} and the rest of ${countyFull}, ${abbr} with in-home ABA therapy and telehealth. About ${pop} residents, one free benefit check away.`,
    `Families in ${name}, ${abbr} (${countyFull}, pop. ${pop}) get one-on-one, BCBA-led ABA at home, with telehealth between visits. We verify benefits free.`,
    `One-on-one ABA therapy in ${name}, ${abbr} — about ${pop} people strong in ${countyFull}. In-home visits, telehealth, and honest start timelines.`,
  ];
  return templates[seed % templates.length];
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const p = await params;
  const cityRes = resolveCity(p);
  if (cityRes) {
    const abbr = siteConfig.states[cityRes.stateSlug].abbr;
    const title = brandTitle(cityRes.svc.title.replace("{city}", `${cityRes.city.name}, ${abbr}`));
    const descs: Record<string, string> = {
      "in-home-aba-therapy": `In-home ABA therapy in ${cityRes.city.name}, ${abbr}: one-on-one sessions at your home, a BCBA-led plan, parent coaching, and a free insurance check.`,
      "autism-evaluation": `Think your child might have autism? How ${cityRes.city.name} families get an autism evaluation — signs, who diagnoses, next steps — and free help getting started.`,
      "daycare-aba": `ABA therapy at your child's daycare in ${cityRes.city.name}, ${abbr}: BCBA-led sessions in the normal day, teacher teamwork, and a free insurance check.`,
      "parent-training": `ABA parent training in ${cityRes.city.name}, ${abbr}: BCBA coaching for mornings, meals and meltdowns — at home or by video. Insurance checked free.`,
    };
    return {
      title: { absolute: title },
      description: descs[cityRes.svc.slug],
      alternates: { canonical: `/${cityRes.stateSlug}/${cityRes.city.slug}/${cityRes.svc.slug}` },
    };
  }
  const resolved = resolve(p);
  if (!resolved) return {};
  const { stateSlug, county, town } = resolved;
  const stateCfg = siteConfig.states[stateSlug];

  // Same-name towns in one state (Twin Lakes, Coal Creek, CO) carry the
  // county — as a comma phrase: Google rewrites bracketed titles ~78%.
  const label = isDuplicateName(stateSlug, town.name)
    ? `${town.name}, ${county.full}`
    : town.name;
  const key = `${stateSlug}/${county.slug}/${town.slug}`;
  const title = localTitle(label, stateCfg.abbr, key);

  // Data-rich description (kids, nearest team, distance) — unique per town.
  // Falls back to the rotating templates if a town has no local record.
  const ctx = townCtx(stateSlug, county, town);
  const description = ctx
    ? localMetaDescription(label, stateCfg.abbr, key)
    : townDescription(
        town.name,
        stateCfg.abbr,
        county.full,
        town.pop.toLocaleString("en-US"),
        hashSeed(`${stateSlug}/${county.slug}/${town.slug}`)
      );

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${stateSlug}/${county.slug}/${town.slug}` },
  };
}

export default async function TownPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const p = await params;
  const cityRes = resolveCity(p);
  if (cityRes) {
    return <CityServiceView stateSlug={cityRes.stateSlug} city={cityRes.city} svc={cityRes.svc} />;
  }
  const resolved = resolve(p);
  if (!resolved) notFound();
  return (
    <TownView
      stateSlug={resolved.stateSlug}
      county={resolved.county}
      town={resolved.town}
    />
  );
}
