import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 text-center">
        <p className="font-mono text-xs text-[var(--accent)] uppercase">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
          Dental Portal Page Not Found
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          Return to the Lumina Dental booking portal or open the Dentist CRM workspace.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/"
            className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white"
          >
            Booking Portal
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-medium text-[var(--ink)]"
          >
            Dentist CRM
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
