import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="mx-auto max-w-3xl flex-1 space-y-6 px-4 py-14 sm:px-6">
        <p className="font-mono text-xs text-[var(--accent)] uppercase">
          Dental Data Protection &amp; Isolation
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Dental Records Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          Lumina Dental &amp; Implant Centre isolates clinical dental schedules,
          FDI odontograms, radiographs (IOPA, OPG, CBCT), and digital invoices
          strictly by authenticated specialist role (`doctorId`) and front-desk
          audit permissions.
        </p>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          In production deployments, uploaded radiographs and STL intraoral scans
          are stored in encrypted private object buckets (AWS S3 / Cloudflare R2)
          accessed exclusively via short-lived signed URLs.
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
