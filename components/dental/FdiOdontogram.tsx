"use client";

import React, { useState } from "react";
import {
  FDI_LOWER_LEFT,
  FDI_LOWER_RIGHT,
  FDI_UPPER_LEFT,
  FDI_UPPER_RIGHT,
  TOOTH_CONDITION_META,
  type DentalChartMap,
  type ToothCondition,
} from "@/lib/types";

interface FdiOdontogramProps {
  patientId: string;
  chart: DentalChartMap;
  onUpdated: () => Promise<void>;
}

const CONDITION_LIST: ToothCondition[] = [
  "HEALTHY",
  "CARIES",
  "RCT_DONE",
  "CROWN",
  "IMPLANT",
  "SCALING_NEEDED",
  "EXTRACTION_PLANNED",
  "MISSING",
];

const FRIENDLY_CONDITION_NAME: Record<ToothCondition, string> = {
  HEALTHY: "Healthy",
  CARIES: "Cavity / Decay",
  RCT_DONE: "Root Canal Done",
  CROWN: "Crown / Cap",
  IMPLANT: "Implant",
  SCALING_NEEDED: "Needs Cleaning",
  EXTRACTION_PLANNED: "Needs Extraction",
  MISSING: "Missing Tooth",
};

export function FdiOdontogram({
  patientId,
  chart,
  onUpdated,
}: FdiOdontogramProps) {
  const [selectedTooth, setSelectedTooth] = useState<string>("46");
  const [status, setStatus] = useState<ToothCondition>(
    chart["46"]?.status ?? "HEALTHY"
  );
  const [note, setNote] = useState<string>(chart["46"]?.note ?? "");
  const [saving, setSaving] = useState(false);

  const selectTooth = (tooth: string) => {
    setSelectedTooth(tooth);
    setStatus(chart[tooth]?.status ?? "HEALTHY");
    setNote(chart[tooth]?.note ?? "");
  };

  const handleSaveTooth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/patients/${patientId}/chart`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tooth: selectedTooth,
          status,
          note,
        }),
      });
      if (res.ok) {
        await onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  const renderToothButton = (tooth: string) => {
    const entry = chart[tooth];
    const cond: ToothCondition = entry?.status ?? "HEALTHY";
    const meta = TOOTH_CONDITION_META[cond];
    const isSelected = selectedTooth === tooth;

    return (
      <button
        key={tooth}
        type="button"
        onClick={() => selectTooth(tooth)}
        title={`Tooth #${tooth}: ${FRIENDLY_CONDITION_NAME[cond]}${entry?.note ? ` — ${entry.note}` : ""}`}
        className={`flex flex-col items-center justify-center rounded-lg border px-1 py-1.5 font-mono transition-all ${
          meta.badgeClass
        } ${
          isSelected
            ? "ring-2 ring-[var(--accent)] ring-offset-1 dark:ring-offset-slate-950"
            : "hover:border-[var(--accent)]"
        }`}
      >
        <span className="text-[11px] font-semibold leading-none num-tabular">
          {tooth}
        </span>
        <span className="mt-1 text-[9px] font-medium tracking-tight opacity-85">
          {meta.short}
        </span>
      </button>
    );
  };

  const flaggedEntries = Object.entries(chart).filter(
    ([, val]) => val.status !== "HEALTHY" || Boolean(val.note)
  );

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold tracking-wider text-[var(--ink)] uppercase">
            Visual Tooth Chart (32 Teeth)
          </h4>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Tap any tooth below to mark a cavity, root canal, crown, or implant.
          </p>
        </div>
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
          Editing Tooth #{selectedTooth}
        </span>
      </div>

      {/* Upper & Lower Arches */}
      <div className="space-y-2.5 overflow-x-auto pb-1">
        <div className="min-w-[520px] space-y-2">
          <div className="flex items-center justify-between text-[10px] font-medium text-[var(--ink-muted)]">
            <span>UPPER RIGHT (Back → Front)</span>
            <span>UPPER LEFT (Front → Back)</span>
          </div>
          <div className="grid grid-cols-16 gap-1">
            {FDI_UPPER_RIGHT.map(renderToothButton)}
            {FDI_UPPER_LEFT.map(renderToothButton)}
          </div>

          <div className="my-1 border-t border-dashed border-[var(--border)]" />

          <div className="grid grid-cols-16 gap-1">
            {FDI_LOWER_RIGHT.map(renderToothButton)}
            {FDI_LOWER_LEFT.map(renderToothButton)}
          </div>
          <div className="flex items-center justify-between text-[10px] font-medium text-[var(--ink-muted)]">
            <span>LOWER RIGHT</span>
            <span>LOWER LEFT</span>
          </div>
        </div>
      </div>

      {/* Plain-English Color Key */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {CONDITION_LIST.filter((c) => c !== "HEALTHY").map((cond) => (
          <span
            key={cond}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${TOOTH_CONDITION_META[cond].badgeClass}`}
          >
            <strong className="font-mono">{TOOTH_CONDITION_META[cond].short}</strong>
            <span>= {FRIENDLY_CONDITION_NAME[cond]}</span>
          </span>
        ))}
      </div>

      {/* Editor for Selected Tooth */}
      <form
        onSubmit={handleSaveTooth}
        className="grid grid-cols-1 gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <label className="block text-[10px] font-medium text-[var(--ink-muted)]">
            Tooth #{selectedTooth} Condition
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ToothCondition)}
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
          >
            {CONDITION_LIST.map((cond) => (
              <option key={cond} value={cond}>
                {FRIENDLY_CONDITION_NAME[cond]}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-6">
          <label className="block text-[10px] font-medium text-[var(--ink-muted)]">
            Dentist Note for Tooth #{selectedTooth}
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Deep cavity, needs root canal + crown"
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>

      {flaggedEntries.length > 0 && (
        <div className="space-y-1 border-t border-[var(--border)] pt-2.5">
          <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
            Marked Teeth Summary ({flaggedEntries.length})
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {flaggedEntries.map(([tooth, entry]) => (
              <button
                key={tooth}
                type="button"
                onClick={() => selectTooth(tooth)}
                className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-left text-[11px] hover:border-[var(--accent)]"
              >
                <span>
                  <strong className="font-mono text-[var(--accent)]">Tooth #{tooth}</strong>{" "}
                  <span className="font-medium text-[var(--ink)]">
                    • {FRIENDLY_CONDITION_NAME[entry.status]}
                  </span>
                  {entry.note && (
                    <span className="block text-[10px] text-[var(--ink-muted)]">
                      {entry.note}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
