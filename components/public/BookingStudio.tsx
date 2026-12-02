"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle,
  Clock,
  MapPin,
  Tooth,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { addDaysIso, getTodayIsoDate } from "@/lib/slots";
import { DENTAL_SPECIALTIES, type DoctorSummary } from "@/lib/types";
import { buildPrefilledDentalWhatsAppUrl } from "@/lib/whatsapp-flow";

interface SlotItem {
  timeSlot: string;
  available: boolean;
}

interface CreatedBooking {
  referenceCode: string;
  appointmentDate: string;
  timeSlot: string;
  toothFocus: string | null;
  doctor: {
    name: string;
    department: string;
    chamberNo: string | null;
  };
  patient: {
    patientCode: string;
    fullName: string;
    phone: string;
  };
}

const DENTAL_CONCERN_PRESETS = [
  "Toothache or sensitivity",
  "Cleaning & checkup",
  "Braces or aligners",
  "Implant or crown",
  "Wisdom tooth pain",
];

export function BookingStudio({
  initialDoctors,
}: {
  initialDoctors: DoctorSummary[];
}) {
  const today = useMemo(() => getTodayIsoDate(), []);
  const dateOptions = useMemo(
    () => [
      { label: "Today", value: today },
      { label: "Tomorrow", value: addDaysIso(today, 1) },
      { label: addDaysIso(today, 2), value: addDaysIso(today, 2) },
    ],
    [today]
  );

  const [selectedDepartment, setSelectedDepartment] = useState<string>("ALL");
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    initialDoctors[0]?.id ?? "doc_endo_1"
  );
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(true);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [age, setAge] = useState<string>("");
  const [gender, setGender] = useState<string>("Female");
  const [visitReason, setVisitReason] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<CreatedBooking | null>(null);

  const filteredDoctors = useMemo(() => {
    if (selectedDepartment === "ALL") return initialDoctors;
    return initialDoctors.filter((d) => d.department === selectedDepartment);
  }, [initialDoctors, selectedDepartment]);

  const activeDoctor = useMemo(
    () =>
      initialDoctors.find((d) => d.id === selectedDoctorId) ??
      filteredDoctors[0] ??
      initialDoctors[0],
    [initialDoctors, filteredDoctors, selectedDoctorId]
  );

  const loadSlots = useCallback(async (docId: string, date: string) => {
    try {
      const res = await fetch(
        `/api/slots?doctorId=${encodeURIComponent(docId)}&date=${encodeURIComponent(date)}`
      );
      const data = await res.json();
      const loaded: SlotItem[] = data.slots ?? [];
      setSlots(loaded);
      const firstOpen = loaded.find((s) => s.available);
      setSelectedSlot(firstOpen ? firstOpen.timeSlot : "");
    } catch {
      setSlots([]);
      setSelectedSlot("");
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeDoctor?.id) return;
    let cancelled = false;
    fetch(
      `/api/slots?doctorId=${encodeURIComponent(activeDoctor.id)}&date=${encodeURIComponent(selectedDate)}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const loaded: SlotItem[] = data.slots ?? [];
        setSlots(loaded);
        const firstOpen = loaded.find((s) => s.available);
        setSelectedSlot(firstOpen ? firstOpen.timeSlot : "");
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([]);
          setSelectedSlot("");
        }
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDoctor?.id, selectedDate]);

  const handleSelectDepartment = (dept: string) => {
    setSelectedDepartment(dept);
    const matching =
      dept === "ALL"
        ? initialDoctors
        : initialDoctors.filter((d) => d.department === dept);
    if (matching.length > 0 && !matching.some((d) => d.id === selectedDoctorId)) {
      setSelectedDoctorId(matching[0].id);
    }
    setConfirmed(null);
    setErrorMsg(null);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!activeDoctor) {
      setErrorMsg("Please choose a dentist first.");
      return;
    }
    if (!selectedSlot) {
      setErrorMsg("Please select an open time slot.");
      return;
    }
    if (!fullName.trim() || !phone.trim()) {
      setErrorMsg("Please enter your full name and mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: activeDoctor.id,
          appointmentDate: selectedDate,
          timeSlot: selectedSlot,
          fullName,
          phone,
          age: age ? Number(age) : undefined,
          gender,
          visitReason: visitReason.trim() || "Dental Checkup",
          source: "WEBSITE",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete booking.");
        return;
      }

      setConfirmed(data.appointment);
      setVisitReason("");
      await loadSlots(activeDoctor.id, selectedDate);
    } catch {
      setErrorMsg("Network error while booking your visit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="specialists" className="space-y-6">
      {/* Clean Specialty Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
            1. Choose Your Dentist
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Select a dentist on the left, then pick your time slot on the right.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectDepartment("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedDepartment === "ALL"
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            All ({initialDoctors.length})
          </button>
          {DENTAL_SPECIALTIES.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => handleSelectDepartment(dept)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedDepartment === dept
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: 3 Clean Dentist Cards (Left) + Simple Booking Card (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-6 space-y-4">
          {filteredDoctors.map((doc) => {
            const isSelected = activeDoctor?.id === doc.id;
            return (
              <div
                key={doc.id}
                className={`rounded-2xl border bg-[var(--surface)] p-5 shadow-sm transition-all ${
                  isSelected
                    ? "border-blue-600 ring-2 ring-blue-600/15"
                    : "border-[var(--border)] hover:border-blue-300 dark:hover:border-blue-800"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      <Tooth size={12} weight="fill" aria-hidden="true" />
                      {doc.department}
                    </span>
                    <h3 className="text-lg font-bold tracking-tight text-[var(--ink)]">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {doc.experienceYears} years experience • {doc.chamberNo ?? "Room 01"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDoctorId(doc.id);
                      setConfirmed(null);
                      setErrorMsg(null);
                      document
                        .getElementById("book-slot")
                        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-[var(--surface-subtle)] text-[var(--ink)] hover:bg-blue-600 hover:text-white"
                    }`}
                  >
                    {isSelected ? "Selected ✓" : "Choose Dentist"}
                  </button>
                </div>

                {doc.bio && (
                  <p className="mt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {doc.bio}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} aria-hidden="true" />
                    {doc.opdTimings}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <MapPin size={13} aria-hidden="true" />
                    {doc.chamberNo ?? "Room 01"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Simple Booking Card (No Pricing) */}
        <div
          id="book-slot"
          className="lg:col-span-6 lg:sticky lg:top-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                2. Pick Time &amp; Confirm
              </p>
              <h3 className="mt-0.5 text-xl font-bold tracking-tight text-[var(--ink)]">
                {activeDoctor?.name ?? "Select a Dentist"}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {activeDoctor?.department} • {activeDoctor?.chamberNo ?? "Room 01"}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <CalendarCheck size={20} weight="fill" aria-hidden="true" />
            </span>
          </div>

          <form onSubmit={handleBookSubmit} className="mt-5 space-y-5">
            {/* Day */}
            <div>
              <span className="block text-xs font-semibold text-[var(--ink)]">
                Select Day
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {dateOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setSelectedDate(opt.value);
                      setConfirmed(null);
                    }}
                    className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors num-tabular ${
                      selectedDate === opt.value
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Open Times */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  Select Open Time
                </span>
                <span className="font-mono text-[11px] font-semibold text-blue-600 num-tabular">
                  {slots.filter((s) => s.available).length} open
                </span>
              </div>

              {slotsLoading ? (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-9 animate-pulse rounded-lg bg-[var(--surface-subtle)]"
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const active = selectedSlot === slot.timeSlot;
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.timeSlot)}
                        className={`rounded-lg border px-2 py-2 font-mono text-xs font-medium transition-all num-tabular ${
                          !slot.available
                            ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-subtle)] text-slate-400 line-through dark:text-slate-600"
                            : active
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)] hover:border-blue-500"
                        }`}
                      >
                        {slot.timeSlot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Patient Details */}
            <div className="space-y-3">
              <span className="block text-xs font-semibold text-[var(--ink)]">
                Your Details
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  aria-label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-blue-600 focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number *"
                  aria-label="Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  max={110}
                  placeholder="Age (Optional)"
                  aria-label="Age"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-blue-600 focus:outline-none"
                />
                <select
                  aria-label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DENTAL_CONCERN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setVisitReason(preset)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                      visitReason === preset
                        ? "border-blue-600 bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300"
                        : "border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Reason for visit (optional)"
                aria-label="Reason for visit"
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-blue-600 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            {confirmed && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle size={17} weight="fill" aria-hidden="true" />
                  <span>Booked! Your Code: {confirmed.referenceCode}</span>
                </div>
                <p className="mt-1.5 leading-relaxed">
                  <strong>{confirmed.timeSlot}</strong> on{" "}
                  <span className="font-mono">{confirmed.appointmentDate}</span> with{" "}
                  <strong>{confirmed.doctor.name}</strong> ({confirmed.doctor.chamberNo}).
                </p>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Confirming..."
                  : selectedSlot
                  ? `Confirm Appointment (${selectedSlot})`
                  : "No Open Slots Left"}
              </button>

              <a
                href={buildPrefilledDentalWhatsAppUrl({
                  department: activeDoctor?.department,
                  doctorName: activeDoctor?.name,
                  date: selectedDate,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <WhatsappLogo
                  size={17}
                  weight="fill"
                  className="text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Book via WhatsApp</span>
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
