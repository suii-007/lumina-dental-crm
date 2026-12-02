import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function TermsPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="mx-auto max-w-3xl flex-1 space-y-6 px-4 py-14 sm:px-6">
        <p className="font-mono text-xs text-[var(--accent)] uppercase">
          Operatory Scheduling &amp; Billing
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Clinic &amp; Billing Terms
        </h1>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          Operatory slots reserved via web or WhatsApp Flow are protected by
          composite slot locks (`doctorId + date + timeSlot`). Patients may
          reschedule or release slots using their `DEN-XXXX` reference code
          prior to chair check-in.
        </p>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          Itemized digital dental invoices reflect diagnostic imaging,
          endodontic, prosthetic, orthodontic, or surgical procedures performed
          and are available immediately for print/PDF download.
        </p>
        <Link
          href="/"
          className="inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white"
        >
          Back to Dental Portal
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
