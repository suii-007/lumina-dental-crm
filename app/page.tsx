import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle,
  Clock,
  ShieldCheck,
  Tooth,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BookingLookupPortal } from "@/components/public/BookingLookupPortal";
import { BookingStudio } from "@/components/public/BookingStudio";
import { WhatsAppFlowSimulator } from "@/components/public/WhatsAppFlowSimulator";
import { getActiveDentists } from "@/lib/dental-queries";
import { prisma } from "@/lib/prisma";
import { getTodayIsoDate } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const doctors = await getActiveDentists();
  const today = getTodayIsoDate();
  const todayCount = await prisma.appointment.count({
    where: { appointmentDate: today, status: { not: "CANCELLED" } },
  });

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--canvas)]">
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Clean Admin-Matched Hero Card */}
        <section className="mx-auto max-w-[1400px] px-4 pt-8 pb-6 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  <Tooth size={14} weight="fill" aria-hidden="true" />
                  Lumina Dental Clinic • Indiranagar
                </span>

                <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
                  Simple, friendly dental booking in seconds.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                  Choose from our 3 dental specialists, pick a convenient time
                  slot, and confirm immediately online or on WhatsApp.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#book-slot"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
                  >
                    <span>Book Appointment</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>

                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                  >
                    <span>Open Admin Dashboard</span>
                  </Link>
                </div>
              </div>

              {/* 3 Clean Summary Stat Tiles (matching the Admin Dashboard KPI cards) */}
              <div className="lg:col-span-5 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--canvas)] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                    <Tooth size={20} weight="fill" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="font-mono text-xl font-bold text-[var(--ink)] num-tabular">
                      {doctors.length}
                    </div>
                    <div className="text-xs font-medium text-[var(--ink-muted)]">
                      Dentists
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--canvas)] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                    <CalendarCheck size={20} weight="fill" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="font-mono text-xl font-bold text-[var(--ink)] num-tabular">
                      {todayCount}
                    </div>
                    <div className="text-xs font-medium text-[var(--ink-muted)]">
                      Visits Today
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--canvas)] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                    <Clock size={20} weight="fill" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="font-mono text-xl font-bold text-[var(--ink)] num-tabular">
                      09:00
                    </div>
                    <div className="text-xs font-medium text-[var(--ink-muted)]">
                      Opens AM
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Trust Row */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 text-xs font-medium text-[var(--ink-muted)] sm:grid-cols-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-blue-600" aria-hidden="true" />
                <span>Hospital-Grade Sterilization</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle size={17} className="text-emerald-600" aria-hidden="true" />
                <span>Instant Slot Confirmation</span>
              </div>
              <div className="flex items-center gap-2">
                <WhatsappLogo size={17} weight="fill" className="text-emerald-600" aria-hidden="true" />
                <span>24/7 WhatsApp Reminders</span>
              </div>
              <div className="flex items-center gap-2">
                <Tooth size={17} className="text-blue-600" aria-hidden="true" />
                <span>Visual Tooth-by-Tooth Care</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 3 Dentists & Simple Booking Form */}
        <section className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <BookingStudio initialDoctors={doctors} />
        </section>

        {/* Section 3: Check Visit & WhatsApp Booking */}
        <section
          id="lookup"
          className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8"
        >
          <div id="whatsapp" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <BookingLookupPortal />
            </div>
            <div className="lg:col-span-6">
              <WhatsAppFlowSimulator doctors={doctors} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
