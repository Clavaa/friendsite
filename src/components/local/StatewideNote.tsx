import Link from "next/link";
import { siteConfig } from "../../../site.config";

/**
 * "We serve the whole state" note — on every location page (state, city,
 * county, town, city×service). Client request, Nov 2026: only the bigger
 * places have a page, so each one says plainly that the rest of the state
 * is served too and how to ask.
 */
export default function StatewideNote({
  stateName,
  tint = "bg-white",
}: {
  stateName: string;
  tint?: string;
}) {
  return (
    <section className={tint} aria-label={`We serve all of ${stateName}`}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 rounded-3xl border border-brand-teal/20 bg-mint-wash p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl sm:text-2xl">
              We serve all of {stateName}
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">
              Don&rsquo;t see your town or county listed? Reach out to our
              team and we&rsquo;ll let you know if we can serve your family.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
            <Link
              href="#intake"
              className="rounded-full bg-brand-teal px-6 py-3 text-center text-[15px] font-bold text-white transition-colors hover:bg-brand-teal-deep"
            >
              Ask our team
            </Link>
            <a
              href={siteConfig.phoneHref}
              className="rounded-full border border-ink/25 bg-white px-6 py-3 text-center text-[15px] font-bold transition-colors hover:border-ink"
            >
              Call {siteConfig.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
