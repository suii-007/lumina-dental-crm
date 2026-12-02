"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle,
  DownloadSimple,
  Eye,
  FilePlus,
  Heartbeat,
  NotePencil,
  Receipt,
  Tooth,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import type { AppointmentStatus, MorningAppointment } from "@/lib/types";
import { FdiOdontogram } from "./FdiOdontogram";

interface DentistMorningBoardProps {
  doctors: { id: string; name: string; department: string }[];
  activeDoctorId: string;
  canSwitchDoctor: boolean;
  onDoctorChange: (doctorId: string) => void;
  appointments: MorningAppointment[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  loading: boolean;
  onStatusChange: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
  onCreateInvoice: (appointment: MorningAppointment) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_BADGE_CLASS: Record<string, string> = {
  BOOKED:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  CONFIRMED:
    "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-900",
  CHECKED_IN:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
  IN_CONSULTATION:
    "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900",
  COMPLETED:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  CANCELLED:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900",
  NO_SHOW:
    "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

const FRIENDLY_STATUS_LABELS: Record<string, string> = {
  BOOKED: "Booked",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Arrived at Desk",
  IN_CONSULTATION: "In Chair",
  COMPLETED: "Done",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

export function DentistMorningBoard({
  doctors,
  activeDoctorId,
  canSwitchDoctor,
  onDoctorChange,
  appointments,
  selectedDate,
  onDateChange,
  loading,
  onStatusChange,
  onCreateInvoice,
  onRefresh,
}: DentistMorningBoardProps) {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [toothNumber, setToothNumber] = useState("#46");
  const [bp, setBp] = useState("122/78 mmHg");
  const [rbs, setRbs] = useState("104 mg/dL");
  const [painVas, setPainVas] = useState("4/10");
  const [diagnosis, setDiagnosis] = useState("");
  const [procedureDone, setProcedureDone] = useState("");
  const [prescription, setPrescription] = useState("");
  const [notes, setNotes] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [showDocForm, setShowDocForm] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("IOPA X-Ray");
  const [docSummary, setDocSummary] = useState("");
  const [savingDoc, setSavingDoc] = useState(false);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a.id === selectedAppointmentId) ?? null,
    [appointments, selectedAppointmentId]
  );

  const activeDoctor = useMemo(
    () => doctors.find((d) => d.id === activeDoctorId),
    [doctors, activeDoctorId]
  );

  const visibleAppointments = useMemo(() => {
    if (statusFilter === "ALL") return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment || !diagnosis.trim() || !prescription.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(
        `/api/patients/${selectedAppointment.patient.id}/records`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            doctorId: activeDoctorId,
            toothNumber,
            diagnosis,
            procedureDone,
            prescription,
            notes,
            bp,
            rbs,
            painVas,
          }),
        }
      );
      if (res.ok) {
        setDiagnosis("");
        setProcedureDone("");
        setPrescription("");
        setNotes("");
        setShowNoteForm(false);
        await onRefresh();
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment || !docTitle.trim()) return;
    setSavingDoc(true);
    try {
      const res = await fetch(
        `/api/patients/${selectedAppointment.patient.id}/documents`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: docTitle,
            docType,
            summary: docSummary,
            fileSize: "640 KB",
          }),
        }
      );
      if (res.ok) {
        setDocTitle("");
        setDocSummary("");
        setShowDocForm(false);
        await onRefresh();
      }
    } finally {
      setSavingDoc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center gap-3">
          {canSwitchDoctor ? (
            <select
              value={activeDoctorId}
              onChange={(e) => onDoctorChange(e.target.value)}
              aria-label="Switch Dentist"
              className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2 text-xs font-medium text-[var(--ink)]"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  Viewing: {d.name} ({d.department})
                </option>
              ))}
            </select>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent)]">
              Showing Only: {activeDoctor?.name}&apos;s Patients
            </div>
          )}

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            aria-label="Schedule Date"
            className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "ALL", label: `All (${appointments.length})` },
            { key: "BOOKED", label: "Booked" },
            { key: "CONFIRMED", label: "Confirmed" },
            { key: "CHECKED_IN", label: "Arrived" },
            { key: "COMPLETED", label: "Done" },
          ].map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatusFilter(st.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st.key
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div
          className={`${
            selectedAppointment ? "lg:col-span-6" : "lg:col-span-12"
          } overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Today&apos;s Patients — {activeDoctor?.name}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Click any patient&apos;s name to view their tooth chart, allergies, and X-rays.
              </p>
            </div>
            <span className="font-mono text-xs text-[var(--accent)] num-tabular">
              {visibleAppointments.length} patient(s)
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 animate-pulse rounded-xl bg-[var(--surface-subtle)]"
                />
              ))}
            </div>
          ) : visibleAppointments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ink-muted)]">
              No patients scheduled for {activeDoctor?.name} on{" "}
              <span className="font-mono">{selectedDate}</span>.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {visibleAppointments.map((appt) => {
                const isOpen = selectedAppointment?.id === appt.id;
                const hasAllergy =
                  appt.patient.allergies &&
                  !appt.patient.allergies.toLowerCase().includes("no known");

                return (
                  <div
                    key={appt.id}
                    className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors ${
                      isOpen
                        ? "bg-[var(--accent-soft)]"
                        : "hover:bg-[var(--surface-subtle)]/60"
                    }`}
                  >
                    <div className="min-w-[220px] flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--ink)] num-tabular">
                          {appt.timeSlot}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--accent)]">
                          {appt.referenceCode}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            STATUS_BADGE_CLASS[appt.status] ?? STATUS_BADGE_CLASS.BOOKED
                          }`}
                        >
                          {FRIENDLY_STATUS_LABELS[appt.status] ?? appt.status}
                        </span>
                        {appt.toothFocus && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink)]">
                            <Tooth size={11} aria-hidden="true" />
                            {appt.toothFocus}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAppointmentId(appt.id);
                            setToothNumber(appt.toothFocus || "#46");
                          }}
                          className="text-left text-sm font-semibold text-[var(--ink)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:text-[var(--accent)]"
                        >
                          {appt.patient.fullName}
                        </button>
                        <span className="text-xs text-[var(--ink-muted)]">
                          {appt.patient.age ? `${appt.patient.age}y` : ""}{" "}
                          {appt.patient.gender ?? ""}
                        </span>
                        {hasAllergy && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            <WarningCircle size={12} weight="fill" aria-hidden="true" />
                            Allergy Warning
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[var(--ink-muted)]">
                        {appt.visitReason} •{" "}
                        <span className="text-[11px]">
                          Booked via {appt.source.toLowerCase()}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={appt.status}
                        aria-label={`Visit status for ${appt.patient.fullName}`}
                        onChange={(e) =>
                          onStatusChange(
                            appt.id,
                            e.target.value as AppointmentStatus
                          )
                        }
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                      >
                        <option value="BOOKED">Booked</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="CHECKED_IN">Arrived at Desk</option>
                        <option value="IN_CONSULTATION">In Chair</option>
                        <option value="COMPLETED">Done</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAppointmentId(appt.id);
                          setToothNumber(appt.toothFocus || "#46");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Tooth Chart</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCreateInvoice(appt)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                      >
                        <Receipt size={14} aria-hidden="true" />
                        <span>Create Bill</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Click-Patient-Name Drawer */}
        {selectedAppointment && (
          <aside className="lg:col-span-6 space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono text-[11px] font-medium text-[var(--accent)] uppercase">
                  Patient File • {selectedAppointment.patient.patientCode}
                </p>
                <h3 className="mt-0.5 text-xl font-semibold text-[var(--ink)]">
                  {selectedAppointment.patient.fullName}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Age {selectedAppointment.patient.age ?? "—"} •{" "}
                  {selectedAppointment.patient.gender ?? "—"} • Blood Group{" "}
                  {selectedAppointment.patient.bloodGroup ?? "—"} •{" "}
                  {selectedAppointment.patient.phone}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close patient file"
                onClick={() => setSelectedAppointmentId(null)}
                className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Allergy & Health Alerts */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 dark:border-rose-900/60 dark:bg-rose-950/40">
                <div className="text-[10px] font-semibold text-rose-700 uppercase dark:text-rose-300">
                  Allergies to Watch Out For
                </div>
                <p className="mt-1 text-xs font-medium text-rose-900 dark:text-rose-200">
                  {selectedAppointment.patient.allergies || "No known allergies"}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3">
                <div className="text-[10px] font-semibold text-[var(--ink-muted)] uppercase">
                  Medical Conditions &amp; Medications
                </div>
                <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                  {selectedAppointment.patient.chronicHistory || "None reported"}
                </p>
              </div>
            </div>

            {/* Interactive Visual Tooth Chart */}
            <FdiOdontogram
              patientId={selectedAppointment.patient.id}
              chart={selectedAppointment.patient.dentalChart}
              onUpdated={onRefresh}
            />

            {/* Past Visits & Treatment Notes */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[var(--ink)] uppercase">
                  <Heartbeat size={15} className="text-[var(--accent)]" aria-hidden="true" />
                  <span>Past Visits &amp; Treatment Notes ({selectedAppointment.patient.history.length})</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setShowNoteForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <NotePencil size={14} aria-hidden="true" />
                  <span>{showNoteForm ? "Cancel" : "+ Add Treatment Note"}</span>
                </button>
              </div>

              {showNoteForm && (
                <form
                  onSubmit={handleSaveRecord}
                  className="space-y-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5"
                >
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <label className="block text-[10px] text-[var(--ink-muted)]">
                        Tooth #
                      </label>
                      <input
                        type="text"
                        placeholder="#46"
                        value={toothNumber}
                        onChange={(e) => setToothNumber(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--ink-muted)]">
                        Blood Pressure
                      </label>
                      <input
                        type="text"
                        value={bp}
                        onChange={(e) => setBp(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--ink-muted)]">
                        Blood Sugar
                      </label>
                      <input
                        type="text"
                        value={rbs}
                        onChange={(e) => setRbs(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--ink-muted)]">
                        Pain (0–10)
                      </label>
                      <input
                        type="text"
                        value={painVas}
                        onChange={(e) => setPainVas(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="What did you find? (e.g., Deep decay in tooth #46)"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    placeholder="Treatment done today (e.g., Root canal cleaning & temporary filling)"
                    value={procedureDone}
                    onChange={(e) => setProcedureDone(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Medicines & home care instructions"
                    value={prescription}
                    onChange={(e) => setPrescription(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    placeholder="Next visit plan (e.g., Crown fitting in 7 days)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <button
                    type="submit"
                    disabled={savingNote}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    <CheckCircle size={14} aria-hidden="true" />
                    <span>{savingNote ? "Saving..." : "Save Treatment Note"}</span>
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {selectedAppointment.patient.history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[var(--accent)]">
                          {item.date}
                        </span>
                        {item.toothNumber && (
                          <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)] border border-[var(--border)]">
                            {item.toothNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {item.doctorName}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[var(--ink)]">
                      {item.diagnosis}
                    </p>
                    {item.procedureDone && (
                      <p className="mt-1 text-[var(--ink-muted)]">
                        <strong>Treatment:</strong> {item.procedureDone}
                      </p>
                    )}
                    <p className="mt-1 whitespace-pre-line text-[var(--ink-muted)]">
                      <strong>Medicines:</strong> {item.prescription}
                    </p>
                    {item.vitals && (
                      <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
                        {item.vitals.bp && <span>BP: {item.vitals.bp}</span>}
                        {item.vitals.rbs && <span>• Sugar: {item.vitals.rbs}</span>}
                        {item.vitals.painVas && <span>• Pain: {item.vitals.painVas}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* X-Rays & Documents */}
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold tracking-wider text-[var(--ink)] uppercase">
                  X-Rays, Scans &amp; Consent Forms ({selectedAppointment.patient.documents.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setShowDocForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <FilePlus size={14} aria-hidden="true" />
                  <span>{showDocForm ? "Cancel" : "+ Upload X-Ray / File"}</span>
                </button>
              </div>

              {showDocForm && (
                <form
                  onSubmit={handleUploadDoc}
                  className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="File name (e.g., X-Ray Tooth #46)"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                    />
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                    >
                      <option value="IOPA X-Ray">Tooth X-Ray (IOPA)</option>
                      <option value="OPG / Panoramic">Full Jaw X-Ray (OPG)</option>
                      <option value="CBCT 3D Scan">3D Bone Scan (CBCT)</option>
                      <option value="Intraoral Scan (STL)">3D Digital Impression</option>
                      <option value="Lab Shade Order">Crown Shade Note</option>
                      <option value="Consent Form">Signed Consent Form</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Short summary of what the X-ray or file shows"
                    value={docSummary}
                    onChange={(e) => setDocSummary(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <button
                    type="submit"
                    disabled={savingDoc}
                    className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    {savingDoc ? "Uploading..." : "Save File"}
                  </button>
                </form>
              )}

              <div className="space-y-2">
                {selectedAppointment.patient.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent)]">
                          {doc.docType}
                        </span>
                        <span className="font-semibold text-[var(--ink)]">{doc.title}</span>
                      </div>
                      {doc.summary && (
                        <p className="mt-1 text-[11px] text-[var(--ink-muted)]">{doc.summary}</p>
                      )}
                      <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                        {doc.uploadedAt} • {doc.fileSize}
                      </p>
                    </div>
                    <a
                      href={doc.fileUrl}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                    >
                      <DownloadSimple size={14} aria-hidden="true" />
                      <span>Download</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
