"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle, Code, WhatsappLogo } from "@phosphor-icons/react";
import { getTodayIsoDate } from "@/lib/slots";
import { DENTAL_SPECIALTIES, type DoctorSummary } from "@/lib/types";
import { DENTAL_WHATSAPP_FLOW_JSON } from "@/lib/whatsapp-flow";

const FRIENDLY_LABELS: Record<string, string> = {
  "Root Canal & General Care": "Root Canal & General Care",
  "Braces & Aligners": "Braces & Aligners",
  "Implants & Oral Surgery": "Implants & Oral Surgery",
};

export function WhatsAppFlowSimulator({
  doctors,
}: {
  doctors: DoctorSummary[];
}) {
  const [viewMode, setViewMode] = useState<"interactive" | "json">("interactive");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [department, setDepartment] = useState<string>(DENTAL_SPECIALTIES[0]);
  const [doctorId, setDoctorId] = useState<string>(doctors[0]?.id ?? "doc_endo_1");
  const [date, setDate] = useState<string>(getTodayIsoDate());
  const [liveSlots, setLiveSlots] = useState<{ id: string; title: string }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [visitReason, setVisitReason] = useState<string>("Tooth pain checkup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const filteredDoctors = useMemo(() => {
    const matches = doctors.filter((d) => d.department === department);
    return matches.length > 0 ? matches : doctors;
  }, [doctors, department]);

  const handleFetchSlots = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/whatsapp/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "FETCH_SLOTS",
          department,
          doctor_id: doctorId,
          appointment_date: date,
        }),
      });
      const json = await res.json();
      const slots: { id: string; title: string }[] =
        json?.data?.available_slots ?? [];
      setLiveSlots(slots);
      setSelectedSlot(slots[0]?.id ?? "");
      setStep(2);
    } catch {
      setError("Could not load open WhatsApp times. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmFlow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !patientName.trim() || !patientPhone.trim()) {
      setError("Please pick a time and enter your name and WhatsApp number.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/whatsapp/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM_BOOKING",
          doctor_id: doctorId,
          appointment_date: date,
          time_slot: selectedSlot,
          patient_name: patientName,
          patient_phone: patientPhone,
          visit_reason: visitReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "That time slot was just taken. Try another.");
        return;
      }
      setConfirmedRef(json?.booking?.referenceCode ?? "DEN-FLOW");
      setStep(3);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-[var(--accent)] uppercase">
              24/7 Automated Chat Booking
            </p>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
              Try Our WhatsApp Booking Flow
            </h3>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("interactive")}
            className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
              viewMode === "interactive"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Try Chat Booking
          </button>
          <button
            type="button"
            onClick={() => setViewMode("json")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-medium transition-colors ${
              viewMode === "json"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Code size={14} aria-hidden="true" />
            <span>Developer JSON</span>
          </button>
        </div>
      </div>

      {viewMode === "json" ? (
        <pre className="mt-4 max-h-[380px] overflow-auto rounded-xl border border-[var(--border)] bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
          {JSON.stringify(DENTAL_WHATSAPP_FLOW_JSON, null, 2)}
        </pre>
      ) : (
        <div className="mt-4 space-y-4">
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--ink-muted)]">
                Patients tap <strong>Book Appointment</strong> inside WhatsApp to see
                real-time open slots without calling reception.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    What do you need help with?
                  </label>
                  <select
                    value={department}
                    onChange={(e) => {
                      const nextDept = e.target.value;
                      setDepartment(nextDept);
                      const first = doctors.find((d) => d.department === nextDept);
                      if (first) setDoctorId(first.id);
                    }}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-xs text-[var(--ink)]"
                  >
                    {DENTAL_SPECIALTIES.map((sp) => (
                      <option key={sp} value={sp}>
                        {FRIENDLY_LABELS[sp] ?? sp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    Choose Dentist
                  </label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-xs text-[var(--ink)]"
                  >
                    {filteredDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} ({doc.chamberNo})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                  Preferred Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleFetchSlots}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy ? "Checking Open Times..." : "See Available Times →"}
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleConfirmFlow} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  Step 2 — Pick a time &amp; enter your name
                </span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[var(--accent)] hover:underline"
                >
                  ← Change Dentist
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {liveSlots.slice(0, 9).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSlot(s.id)}
                    className={`rounded-lg border px-2 py-2 font-mono text-xs num-tabular ${
                      selectedSlot === s.id
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-[var(--border)] bg-[var(--canvas)] text-[var(--ink)]"
                    }`}
                  >
                    {s.id}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Your Full Name"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Your WhatsApp Number"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-xs text-[var(--ink)]"
                />
              </div>

              <input
                type="text"
                placeholder="Reason for visit (e.g., Toothache, Cleaning)"
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-xs text-[var(--ink)]"
              />

              {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy ? "Confirming..." : "Confirm Booking via WhatsApp"}
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
                <span>WhatsApp Booking Confirmed: {confirmedRef}</span>
              </div>
              <p>
                Your visit on {date} at {selectedSlot} is saved, and automatic 24-hour
                &amp; 2-hour WhatsApp reminders are scheduled.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setConfirmedRef(null);
                  setPatientName("");
                  setPatientPhone("");
                }}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800"
              >
                Try Another Test Booking
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
