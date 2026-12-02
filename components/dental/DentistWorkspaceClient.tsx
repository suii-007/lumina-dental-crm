"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  CalendarBlank,
  CalendarPlus,
  ChartBar,
  ChatCircleDots,
  CurrencyInr,
  FirstAidKit,
  House,
  List,
  MagnifyingGlass,
  Moon,
  Receipt,
  Stethoscope,
  Sun,
  Tooth,
  Users,
  X,
} from "@phosphor-icons/react";
import { useTheme } from "@/components/ThemeProvider";
import { WhatsAppFlowSimulator } from "@/components/public/WhatsAppFlowSimulator";
import {
  DENTAL_TIME_SLOTS,
  formatCurrencyINR,
  getTodayIsoDate,
} from "@/lib/slots";
import {
  canSwitchDoctor,
  type AppointmentStatus,
  type DashboardOverviewStats,
  type DentalServiceItem,
  type DoctorSummary,
  type InvoiceRecord,
  type MorningAppointment,
  type PatientProfile,
  type StaffSession,
  type UserRole,
} from "@/lib/types";
import { DashboardOverviewPanel } from "./DashboardOverviewPanel";
import { DentalAnalyticsPanel } from "./DentalAnalyticsPanel";
import {
  DentalInvoiceLedgerTable,
  DentalInvoicePanel,
} from "./DentalInvoicePanel";
import { DentistMorningBoard } from "./DentistMorningBoard";
import { FdiOdontogram } from "./FdiOdontogram";

type NavSection =
  | "dashboard"
  | "appointments"
  | "doctors"
  | "services"
  | "patients"
  | "billing"
  | "messages"
  | "reports";

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: "Dashboard",
  appointments: "Appointments",
  doctors: "Doctors",
  services: "Dental Services",
  patients: "Patients",
  billing: "Billing & Invoices",
  messages: "WhatsApp & Messages",
  reports: "Reports & Export",
};

export function DentistWorkspaceClient({
  doctors,
  services,
  initialSession,
  initialAppointments,
  initialInvoices,
  initialOverview,
  initialPatients,
  initialTab = "dashboard",
}: {
  doctors: DoctorSummary[];
  services: DentalServiceItem[];
  initialSession: StaffSession;
  initialAppointments: MorningAppointment[];
  initialInvoices: InvoiceRecord[];
  initialOverview: DashboardOverviewStats;
  initialPatients: PatientProfile[];
  initialTab?: string;
}) {
  const { theme, toggleTheme } = useTheme();
  const [session, setSession] = useState<StaffSession>(initialSession);
  const [activeDoctorId, setActiveDoctorId] = useState<string>(
    initialSession.doctorId ?? doctors[0]?.id ?? "doc_endo_1"
  );
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate());
  const [appointments, setAppointments] =
    useState<MorningAppointment[]>(initialAppointments);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialInvoices);
  const [overview, setOverview] =
    useState<DashboardOverviewStats>(initialOverview);
  const [patients, setPatients] = useState<PatientProfile[]>(initialPatients);
  const [loading, setLoading] = useState<boolean>(false);

  const normalizedTab: NavSection =
    initialTab === "billing"
      ? "billing"
      : initialTab === "reports"
      ? "reports"
      : initialTab === "appointments"
      ? "appointments"
      : initialTab === "patients"
      ? "patients"
      : initialTab === "doctors"
      ? "doctors"
      : initialTab === "services"
      ? "services"
      : initialTab === "messages"
      ? "messages"
      : "dashboard";

  const [activeSection, setActiveSection] = useState<NavSection>(normalizedTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Selected patient in Patients directory
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    initialPatients[0]?.id ?? null
  );

  // Billing target
  const [billingTarget, setBillingTarget] = useState<MorningAppointment | null>(
    initialAppointments[0] ?? null
  );

  // Walk-In Booking Bar
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInSlot, setWalkInSlot] = useState<string>(DENTAL_TIME_SLOTS[3]);
  const [walkInTooth, setWalkInTooth] = useState("");
  const [walkInReason, setWalkInReason] = useState("");
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInSaving, setWalkInSaving] = useState(false);

  const allowDoctorSwitch = canSwitchDoctor(session.role);

  const activeDoctor = useMemo(
    () => doctors.find((d) => d.id === activeDoctorId) ?? doctors[0],
    [doctors, activeDoctorId]
  );

  const fetchScopedData = useCallback(
    async (docId: string, date: string, roleOverride?: UserRole) => {
      setLoading(true);
      const effectiveRole = roleOverride ?? session.role;
      const scopeParam = effectiveRole === "DOCTOR" ? "doctor" : "all";
      try {
        const [apptRes, invRes, dashRes] = await Promise.all([
          fetch(
            `/api/appointments?doctorId=${encodeURIComponent(docId)}&date=${encodeURIComponent(date)}`
          ),
          fetch(`/api/invoices?doctorId=${encodeURIComponent(docId)}`),
          fetch(
            `/api/dashboard?doctorId=${encodeURIComponent(docId)}&scope=${scopeParam}`
          ),
        ]);

        if (apptRes.ok) {
          const apptJson = await apptRes.json();
          const list: MorningAppointment[] = apptJson.appointments ?? [];
          setAppointments(list);
          setBillingTarget((prev) =>
            list.length > 0
              ? prev && list.some((a) => a.id === prev.id)
                ? prev
                : list[0]
              : null
          );
        }
        if (invRes.ok) {
          const invJson = await invRes.json();
          setInvoices(invJson.invoices ?? []);
        }
        if (dashRes.ok) {
          const dashJson = await dashRes.json();
          if (dashJson.overview) setOverview(dashJson.overview);
          if (dashJson.patients) setPatients(dashJson.patients);
        }
      } finally {
        setLoading(false);
      }
    },
    [session.role]
  );

  const updateRoleSession = async (role: UserRole, doctorId: string) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, doctorId }),
    });
    if (res.ok) {
      const json = await res.json();
      setSession(json.session);
      const effectiveDoc = json.session.doctorId ?? doctorId;
      setActiveDoctorId(effectiveDoc);
      await fetchScopedData(effectiveDoc, selectedDate, role);
    }
  };

  const handleDoctorChange = async (nextDoctorId: string) => {
    if (!allowDoctorSwitch) return;
    setActiveDoctorId(nextDoctorId);
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: session.role, doctorId: nextDoctorId }),
    });
    await fetchScopedData(nextDoctorId, selectedDate);
  };

  const handleDateChange = async (nextDate: string) => {
    setSelectedDate(nextDate);
    await fetchScopedData(activeDoctorId, nextDate);
  };

  const handleStatusChange = async (
    appointmentId: string,
    status: AppointmentStatus
  ) => {
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: appointmentId, status }),
    });
    if (res.ok) {
      await fetchScopedData(activeDoctorId, selectedDate);
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkInError(null);
    if (!walkInName.trim() || !walkInPhone.trim()) {
      setWalkInError("Patient name and mobile are required.");
      return;
    }
    setWalkInSaving(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: activeDoctorId,
          appointmentDate: selectedDate,
          timeSlot: walkInSlot,
          fullName: walkInName,
          phone: walkInPhone,
          toothFocus: walkInTooth || undefined,
          visitReason: walkInReason || "Walk-In Dental Checkup",
          source: "RECEPTION",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setWalkInError(json.error || "Slot already taken.");
        return;
      }
      setWalkInName("");
      setWalkInPhone("");
      setWalkInTooth("");
      setWalkInReason("");
      setShowWalkIn(false);
      await fetchScopedData(activeDoctorId, selectedDate);
    } finally {
      setWalkInSaving(false);
    }
  };

  // Search filtering for appointments and patients
  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter(
      (a) =>
        a.patient.fullName.toLowerCase().includes(q) ||
        a.referenceCode.toLowerCase().includes(q) ||
        a.visitReason.toLowerCase().includes(q) ||
        (a.toothFocus && a.toothFocus.toLowerCase().includes(q))
    );
  }, [appointments, searchQuery]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [patients, searchQuery]);

  const selectedPatient = useMemo(
    () =>
      patients.find((p) => p.id === selectedPatientId) ??
      filteredPatients[0] ??
      null,
    [patients, filteredPatients, selectedPatientId]
  );

  const navItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ size?: number; weight?: "fill" | "regular"; className?: string }>;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: House },
    { id: "appointments", label: "Appointments", icon: CalendarBlank },
    { id: "doctors", label: "Doctors", icon: Stethoscope },
    { id: "services", label: "Services", icon: FirstAidKit },
    { id: "patients", label: "Patients", icon: Users },
    { id: "billing", label: "Billing", icon: Receipt },
    { id: "messages", label: "Messages", icon: ChatCircleDots },
    { id: "reports", label: "Reports", icon: ChartBar },
  ];

  const doctorInitials = activeDoctor?.name
    .replace("Dr. ", "")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-hidden bg-[#F4F7FB] text-[var(--ink)] dark:bg-[#0a0f14]">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Dark Navy Sidebar (Klinik-inspired) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-[#0F1F3D] text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Tooth size={20} weight="fill" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">
                Lumina
              </span>
              <span className="block text-[10px] font-medium text-blue-200/80">
                Dental Clinic CRM
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Clinic Admin Navigation" className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-950/30"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon
                  size={18}
                  weight={active ? "fill" : "regular"}
                  className={active ? "text-white" : "text-slate-400"}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Patient Portal Link */}
        <div className="border-t border-white/10 p-4 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl bg-white/8 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
          >
            <span>Patient Booking Site</span>
            <ArrowSquareOut size={15} aria-hidden="true" />
          </Link>
          <div className="px-1 text-[10px] text-slate-400">
            {session.role === "DOCTOR"
              ? `Locked: ${activeDoctor?.name}`
              : `Role: ${session.role}`}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Top White Header Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--ink)] lg:hidden"
            >
              <List size={18} />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--ink)] sm:text-xl">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search Box */}
            <div className="relative hidden md:block">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient or DEN-code..."
                aria-label="Search patient or booking code"
                className="w-56 rounded-full border border-[var(--border)] bg-[var(--canvas)] py-1.5 pr-3 pl-8 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Role Switcher with Avatar */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--canvas)] py-1 pr-3 pl-1.5 text-xs">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 font-mono text-[11px] font-bold text-white">
                {doctorInitials || "DR"}
              </span>
              <select
                aria-label="Active View Role"
                value={session.role}
                onChange={(e) =>
                  updateRoleSession(e.target.value as UserRole, activeDoctorId)
                }
                className="bg-transparent text-xs font-medium text-[var(--ink)] focus:outline-none"
              >
                <option value="ADMIN">Admin (All Doctors)</option>
                <option value="RECEPTION">Front Desk</option>
                <option value="DOCTOR">Doctor ({activeDoctor?.name})</option>
                <option value="BILLING">Billing</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowWalkIn((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
            >
              <CalendarPlus size={15} aria-hidden="true" />
              <span className="hidden sm:inline">+ Walk-In</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* Main Scrollable Workspace */}
        <main className="flex-1 space-y-6 p-4 sm:p-6">
          {/* Quick Walk-In Form */}
          {showWalkIn && (
            <form
              onSubmit={handleCreateWalkIn}
              className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:grid-cols-6 dark:border-blue-900 dark:bg-blue-950/30"
            >
              <input
                type="text"
                required
                placeholder="Patient Full Name"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <input
                type="tel"
                required
                placeholder="Mobile (+91...)"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <select
                value={walkInSlot}
                onChange={(e) => setWalkInSlot(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
              >
                {DENTAL_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Tooth # (opt.)"
                value={walkInTooth}
                onChange={(e) => setWalkInTooth(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
              />
              <input
                type="text"
                placeholder="Reason for visit"
                value={walkInReason}
                onChange={(e) => setWalkInReason(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <button
                type="submit"
                disabled={walkInSaving}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                {walkInSaving ? "Saving..." : "Save Walk-In"}
              </button>
              {walkInError && (
                <p className="sm:col-span-6 text-xs font-medium text-rose-700">
                  {walkInError}
                </p>
              )}
            </form>
          )}

          {/* SECTION 1: DASHBOARD OVERVIEW (4 KPI Cards + Bar Chart + Donut Chart + Today's Schedule) */}
          {activeSection === "dashboard" && (
            <div className="space-y-6">
              <DashboardOverviewPanel
                stats={overview}
                onSelectKpiFilter={() => setActiveSection("appointments")}
              />

              <DentistMorningBoard
                doctors={doctors}
                activeDoctorId={activeDoctorId}
                canSwitchDoctor={allowDoctorSwitch}
                onDoctorChange={handleDoctorChange}
                appointments={filteredAppointments}
                selectedDate={selectedDate}
                onDateChange={handleDateChange}
                loading={loading}
                onStatusChange={handleStatusChange}
                onCreateInvoice={(appt) => {
                  setBillingTarget(appt);
                  setActiveSection("billing");
                }}
                onRefresh={() => fetchScopedData(activeDoctorId, selectedDate)}
              />
            </div>
          )}

          {/* SECTION 2: APPOINTMENTS (Morning Dentist Rundown + Tooth Chart Drawer) */}
          {activeSection === "appointments" && (
            <DentistMorningBoard
              doctors={doctors}
              activeDoctorId={activeDoctorId}
              canSwitchDoctor={allowDoctorSwitch}
              onDoctorChange={handleDoctorChange}
              appointments={filteredAppointments}
              selectedDate={selectedDate}
              onDateChange={handleDateChange}
              loading={loading}
              onStatusChange={handleStatusChange}
              onCreateInvoice={(appt) => {
                setBillingTarget(appt);
                setActiveSection("billing");
              }}
              onRefresh={() => fetchScopedData(activeDoctorId, selectedDate)}
            />
          )}

          {/* SECTION 3: DOCTORS DIRECTORY */}
          {activeSection === "doctors" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => {
                const isCurrent = doc.id === activeDoctorId;
                return (
                  <div
                    key={doc.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-[var(--surface)] p-5 shadow-sm ${
                      isCurrent
                        ? "border-blue-500 ring-2 ring-blue-500/15"
                        : "border-[var(--border)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {doc.department}
                        </span>
                        <span className="font-mono text-sm font-bold text-[var(--ink)] num-tabular">
                          {formatCurrencyINR(doc.consultFee)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-[var(--ink)]">
                        {doc.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {doc.qualification}
                      </p>
                      <p className="mt-2 text-xs text-[var(--ink-muted)]">
                        {doc.chamberNo} • {doc.opdTimings} • {doc.experienceYears} yrs exp
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        if (session.role === "DOCTOR") {
                          await updateRoleSession("ADMIN", doc.id);
                        } else {
                          await handleDoctorChange(doc.id);
                        }
                        setActiveSection("appointments");
                      }}
                      className={`mt-4 w-full rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                        isCurrent
                          ? "bg-blue-600 text-white"
                          : "bg-[var(--surface-subtle)] text-[var(--ink)] hover:bg-blue-600 hover:text-white"
                      }`}
                    >
                      {isCurrent ? "Viewing This Doctor" : "Open Doctor's Schedule"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* SECTION 4: DENTAL SERVICES CATALOG */}
          {activeSection === "services" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {srv.specialty}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {srv.duration}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-[var(--ink)]">
                      {srv.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {srv.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[var(--ink)] num-tabular">
                      <CurrencyInr size={14} aria-hidden="true" />
                      {srv.priceInr.toLocaleString("en-IN")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSection("billing")}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Bill Procedure →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION 5: PATIENTS DIRECTORY + 32-TOOTH CHART */}
          {activeSection === "patients" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="border-b border-[var(--border)] px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-[var(--ink)]">
                    All Dental Patients ({filteredPatients.length})
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Select any patient to inspect their visual tooth chart and records.
                  </p>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {filteredPatients.map((p) => {
                    const active = selectedPatient?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPatientId(p.id)}
                        className={`flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors ${
                          active
                            ? "bg-blue-50 dark:bg-blue-950/40"
                            : "hover:bg-[var(--surface-subtle)]/60"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold text-[var(--ink)]">
                            {p.fullName}
                          </div>
                          <div className="text-xs text-[var(--ink-muted)]">
                            {p.patientCode} • {p.phone}
                          </div>
                        </div>
                        <span className="font-mono text-xs text-blue-600">
                          {p.age ? `${p.age}y` : ""} {p.gender ?? ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7">
                {selectedPatient ? (
                  <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
                      <div>
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          {selectedPatient.patientCode}
                        </span>
                        <h3 className="text-xl font-semibold text-[var(--ink)]">
                          {selectedPatient.fullName}
                        </h3>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {selectedPatient.phone} • Blood {selectedPatient.bloodGroup ?? "—"} •{" "}
                          Allergies: {selectedPatient.allergies || "None"}
                        </p>
                      </div>
                    </div>

                    <FdiOdontogram
                      patientId={selectedPatient.id}
                      chart={selectedPatient.dentalChart}
                      onUpdated={() => fetchScopedData(activeDoctorId, selectedDate)}
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--ink-muted)]">
                    Select a patient on the left to view their dental chart.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 6: BILLING & INVOICES */}
          {activeSection === "billing" && (
            <div className="space-y-6">
              {billingTarget ? (
                <DentalInvoicePanel
                  key={billingTarget.id}
                  patientId={billingTarget.patient.id}
                  patientName={billingTarget.patient.fullName}
                  patientCode={billingTarget.patient.patientCode}
                  doctorId={activeDoctor.id}
                  doctorName={activeDoctor.name}
                  department={activeDoctor.department}
                  defaultFee={activeDoctor.consultFee}
                  onInvoiceCreated={() =>
                    fetchScopedData(activeDoctorId, selectedDate)
                  }
                />
              ) : (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-xs text-[var(--ink-muted)]">
                  Pick a patient from Appointments and click{" "}
                  <strong>Create Bill</strong> to make an itemized receipt.
                </div>
              )}

              <DentalInvoiceLedgerTable invoices={invoices} />
            </div>
          )}

          {/* SECTION 7: WHATSAPP & MESSAGES */}
          {activeSection === "messages" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <WhatsAppFlowSimulator doctors={doctors} />
              </div>
              <div className="lg:col-span-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  Recent WhatsApp &amp; Morning Rundown Activity
                </h3>
                <div className="mt-4 space-y-2.5">
                  {overview.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold text-blue-600">
                          {log.channel}
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          {log.recipient}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink)]">{log.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 8: REPORTS & CSV EXPORT */}
          {activeSection === "reports" && (
            <DentalAnalyticsPanel
              activeDoctorId={activeDoctorId}
              activeDoctorName={activeDoctor?.name ?? "Dentist"}
            />
          )}
        </main>
      </div>
    </div>
  );
}
