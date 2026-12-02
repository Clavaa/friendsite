import Link from "next/link";
import type { StateSlug } from "../../../site.config";
import { CITY_SERVICES, cityJobsFor } from "../../lib/metro";

/**
 * Team-city hub blocks: the city×service cards and the city job links.
 */

const SERVICE_BLURB: Record<string, string> = {
  "in-home-aba-therapy": "One-on-one sessions at your kitchen table, with a BCBA-led plan and parent coaching.",
  "autism-evaluation": "Signs to watch for, who diagnoses, and how we help you get an evaluation booked.",
  "daycare-aba": "Sessions inside your child's normal daycare day, with teacher teamwork.",
  "parent-training": "BCBA coaching for mornings, meals and meltdowns — at home or by video.",
};

export function CityServiceCards({ state, city }: { state: StateSlug; city: { name: string; slug: string } }) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl sm:text-3xl">Autism therapy services in {city.name}</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {CITY_SERVICES.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/${state}/${city.slug}/${s.slug}`}
                className="block h-full rounded-3xl bg-cream p-6 transition-shadow hover:shadow-card-lg"
              >
                <span className="font-display text-xl text-brand-teal">
                  {s.label} in {city.name} →
                </span>
                <span className="mt-2 block text-[15px] leading-relaxed text-ink-soft">{SERVICE_BLURB[s.slug]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CityJobLinks({ state, city }: { state: StateSlug; city: { name: string; slug: string } }) {
  const jobs = cityJobsFor(state, city.slug);
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="font-display text-2xl">Work with us in {city.name}</h2>
        <p className="mt-2 max-w-3xl text-[15px] text-ink-soft">
          We&rsquo;re growing in the {city.name} area. Paid training toward certification, real BCBA
          supervision, and caseloads sized for good work.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2.5">
          {jobs.map((j) => (
            <li key={j.slug}>
              <Link
                href={`/careers/${j.slug}`}
                className="rounded-full border border-line bg-cream px-4 py-2 text-[15px] font-semibold transition-colors hover:border-brand-teal hover:text-brand-teal"
              >
                {j.role.toUpperCase()} jobs in {city.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
