"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "../lib/analytics";

/**
 * Job application form for the careers pages (client request, 11/2026):
 * the Apply buttons open this short form instead of an email draft.
 * Name, email, phone and the role — the role is filled in from the button
 * that was clicked. Posts to /api/lead with type "career", so it lands in
 * the same inbox and on /admin as the family forms.
 *
 * <ApplyButton role="BCBA"> can sit anywhere (server components included);
 * one <ApplyDialog /> per page listens for it.
 */

export const APPLY_ROLES = ["BCBA", "RBT", "Student analyst", "Other"] as const;
export type ApplyRole = (typeof APPLY_ROLES)[number];

const ROLE_LABEL: Record<ApplyRole, string> = {
  BCBA: "Board Certified Behavior Analyst (BCBA)",
  RBT: "Behavior Technician (RBT)",
  "Student analyst": "Student analyst (BCBA track)",
  Other: "Something else",
};

const EVENT = "sunbird:apply";

export function ApplyButton({
  role,
  className,
  children,
}: {
  role: ApplyRole;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(EVENT, { detail: role }))}
    >
      {children}
    </button>
  );
}

type Status = "idle" | "submitting" | "success" | "error";

const field =
  "w-full rounded-xl border border-line bg-cream/60 px-3.5 py-2.5 text-[16px] placeholder:text-ink-soft/60 focus:border-brand-teal focus:bg-white";

export function ApplyDialog({ sourcePage = "careers" }: { sourcePage?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState<ApplyRole>("BCBA");
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    const onApply = (e: Event) => {
      const r = (e as CustomEvent<ApplyRole>).detail;
      setRole(APPLY_ROLES.includes(r) ? r : "Other");
      setStatus("idle");
      ref.current?.showModal();
    };
    window.addEventListener(EVENT, onApply);
    return () => window.removeEventListener(EVENT, onApply);
  }, []);

  const close = () => ref.current?.close();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setStatus("submitting");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, type: "career", sourcePage }),
      });
      if (!res.ok) throw new Error(String(res.status));
      // Not a family lead: its own event, so ad conversions stay clean.
      track("job_application", { role });
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="apply-heading"
      onClick={(e) => { if (e.target === ref.current) close(); }}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white p-0 text-ink shadow-card-lg backdrop:bg-ink/55"
    >
      <div className="relative p-6 sm:p-8">
        <div className="rainbow-strip absolute inset-x-0 top-0" aria-hidden="true" />
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-4 grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-cream hover:text-ink"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>

        {status === "success" ? (
          <div role="status" aria-live="polite">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-meadow-wash text-meadow-deep">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12l5 5 9-11" /></svg>
            </div>
            <h2 id="apply-heading" className="font-display mt-4 text-2xl">Thank you — we got it.</h2>
            <p className="mt-2 text-ink-soft">
              Someone from our team will reach out about the next step.
            </p>
            <button type="button" onClick={close} className="mt-6 rounded-full bg-brand-teal px-7 py-3 text-[15px] font-bold text-white hover:bg-brand-teal-deep">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2 id="apply-heading" className="font-display pr-10 text-2xl leading-snug">Apply to join Sunbird</h2>
            <p className="mt-1.5 text-[15px] text-ink-soft">Four quick fields. A real person gets back to you.</p>

            {/* Honeypot — hidden from people, tempting to bots */}
            <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor="apply-website">Website</label>
              <input id="apply-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <div className="mt-5 grid gap-3.5">
              <div>
                <label htmlFor="apply-name" className="mb-1 block text-sm font-bold">Your name</label>
                <input id="apply-name" name="parentName" type="text" required autoComplete="name" placeholder="First and last name" className={field} />
              </div>
              <div>
                <label htmlFor="apply-email" className="mb-1 block text-sm font-bold">Email</label>
                <input id="apply-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
              </div>
              <div>
                <label htmlFor="apply-phone" className="mb-1 block text-sm font-bold">Phone</label>
                <input id="apply-phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="(555) 555-5555" className={field} />
              </div>
              <div>
                <label htmlFor="apply-role" className="mb-1 block text-sm font-bold">Role you&rsquo;re applying for</label>
                <select id="apply-role" name="role" required value={role} onChange={(e) => setRole(e.target.value as ApplyRole)} className={field}>
                  {APPLY_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" disabled={status === "submitting"} className="mt-5 w-full rounded-full bg-brand-teal px-6 py-3.5 text-[16px] font-bold text-white transition-colors hover:bg-brand-teal-deep disabled:opacity-60">
              {status === "submitting" ? "Sending…" : "Send my application"}
            </button>
            {status === "error" && (
              <p className="mt-3 text-sm font-semibold text-[#B23A2B]" role="alert">
                Something went wrong sending that. Please try again.
              </p>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
}
