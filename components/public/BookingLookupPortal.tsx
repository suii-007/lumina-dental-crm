"use client";

import React, { useState } from "react";
import { MagnifyingGlass, Calendar, XCircle } from "@phosphor-icons/react";
import { DENTAL_TIME_SLOTS } from "@/lib/slots";

interface LookupAppointment {
  id: string;
  referenceCode: string;
  appointmentDate: string;
  timeSlot: string;
  visitReason: string;
  toothFocus: string | null;
  source: string;
  status: string;
  doctor: {
    id: string;
    name: string;
    department: string;
    chamberNo: string | null;
  };
  patient: {
    fullName: string;
    patientCode: string;
    phone: string;
  };
}

const FRIENDLY_STATUS: Record<string, string> = {
  BOOKED: "Booked",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked In",
  IN_CONSULTATION: "With Dentist",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "Missed",
};

export function BookingLookupPortal() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LookupAppointment[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<string | null>(null);
  const [newSlot, setNewSlot] = useState<string>(DENTAL_TIME_SLOTS[4]);

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/appointments/lookup?query=${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      setResults(data.appointments ?? []);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(query);
  };

  const handleCancel = async (id: string) => {
    setFeedback(null);
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "CANCELLED" }),
    });
    if (res.ok) {
      setFeedback("Your appointment has been cancelled and the time slot is now open.");
      await runSearch(query);
    }
  };

  const handleReschedule = async (id: string) => {
    setFeedback(null);
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, timeSlot: newSlot, status: "CONFIRMED" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "That time slot is already booked. Please pick another.");
      return;
    }
    setRescheduleTarget(null);
    setFeedback(`Updated! Your appointment is now moved to ${newSlot}.`);
    await runSearch(query);
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-wider text-[var(--accent)] uppercase">
            Already Booked?
          </p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
            Check, Reschedule, or Cancel Your Visit
          </h3>
        </div>
      </div>

      <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
        Enter your booking code (like <code>DEN-4821</code>) or the mobile number you
        used to book.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Booking code (DEN-4821) or mobile number"
          aria-label="Booking Code or Mobile Number"
          className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <MagnifyingGlass size={16} aria-hidden="true" />
          <span>{loading ? "Checking..." : "Find My Visit"}</span>
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
        <span>Quick examples:</span>
        {[
          { label: "Raghavendra (DEN-4821)", value: "DEN-4821" },
          { label: "Nandini (DEN-4824)", value: "DEN-4824" },
          { label: "Mobile +91 98450 22190", value: "+91 98450 22190" },
        ].map((sample) => (
          <button
            key={sample.value}
            type="button"
            onClick={() => {
              setQuery(sample.value);
              runSearch(sample.value);
            }}
            className="rounded-full border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-0.5 text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {feedback}
        </div>
      )}

      {searched && results.length === 0 && !loading && (
        <p className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-4 py-3 text-xs text-[var(--ink-muted)]">
          We couldn&apos;t find any visit matching &ldquo;{query}&rdquo;. Double-check your{" "}
          <code>DEN-XXXX</code> code or mobile number.
        </p>
      )}

      {results.length > 0 && (
        <div className="mt-4 space-y-3">
          {results.map((appt) => (
            <div
              key={appt.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                      {appt.referenceCode}
                    </span>
                    <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink)]">
                      {FRIENDLY_STATUS[appt.status] ?? appt.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                    {appt.patient.fullName} — with {appt.doctor.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {appt.appointmentDate} at <strong>{appt.timeSlot}</strong> •{" "}
                    {appt.doctor.chamberNo} • {appt.visitReason}
                  </p>
                </div>

                {appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRescheduleTarget(
                          rescheduleTarget === appt.id ? null : appt.id
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                    >
                      <Calendar size={14} aria-hidden="true" />
                      <span>Change Time</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(appt.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                    >
                      <XCircle size={14} aria-hidden="true" />
                      <span>Cancel Visit</span>
                    </button>
                  </div>
                )}
              </div>

              {rescheduleTarget === appt.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                  <span className="text-xs text-[var(--ink-muted)]">New time:</span>
                  <select
                    value={newSlot}
                    onChange={(e) => setNewSlot(e.target.value)}
                    aria-label="Pick a new time"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
                  >
                    {DENTAL_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleReschedule(appt.id)}
                    className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    Save New Time
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
