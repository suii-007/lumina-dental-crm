import React from "react";
import Link from "next/link";
import { Tooth } from "@phosphor-icons/react/dist/ssr";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[var(--ink)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
              <Tooth size={18} weight="fill" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Lumina Dental &amp; Implant Centre
            </span>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--ink-muted)]">
            100 Feet Road, Indiranagar, Bengaluru 560038 • Open Mon–Sat, 09:00 AM
            – 06:00 PM • Gentle specialist dental care with digital X-rays and
            transparent pricing.
          </p>
        </div>

        <div className="md:col-span-2 space-y-2.5 text-xs">
          <div className="font-mono text-[11px] font-medium tracking-wider text-[var(--ink)] uppercase">
            For Patients
          </div>
          <ul className="space-y-2 text-[var(--ink-muted)]">
            <li>
              <Link href="/#specialists" className="hover:text-[var(--ink)]">
                Find a Dentist
              </Link>
            </li>
            <li>
              <Link href="/#book-slot" className="hover:text-[var(--ink)]">
                Book an Appointment
              </Link>
            </li>
            <li>
              <Link href="/#lookup" className="hover:text-[var(--ink)]">
                Check or Reschedule Visit
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-2.5 text-xs">
          <div className="font-mono text-[11px] font-medium tracking-wider text-[var(--ink)] uppercase">
            For Clinic Staff
          </div>
          <ul className="space-y-2 text-[var(--ink-muted)]">
            <li>
              <Link href="/dashboard" className="hover:text-[var(--ink)]">
                Today&apos;s Patient Schedule
              </Link>
            </li>
            <li>
              <Link href="/dashboard?tab=billing" className="hover:text-[var(--ink)]">
                Create Patient Bill
              </Link>
            </li>
            <li>
              <Link href="/dashboard?tab=reports" className="hover:text-[var(--ink)]">
                Clinic Reports &amp; CSV
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-xs">
          <div className="font-mono text-[11px] font-medium tracking-wider text-[var(--ink)] uppercase">
            Help &amp; Policies
          </div>
          <ul className="space-y-2 text-[var(--ink-muted)]">
            <li>
              <Link href="/#whatsapp" className="hover:text-[var(--ink)]">
                Book on WhatsApp
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[var(--ink)]">
                Patient Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[var(--ink)]">
                Appointment &amp; Billing Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
