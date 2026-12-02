"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BellRinging, DownloadSimple } from "@phosphor-icons/react";
import { addDaysIso, formatCurrencyINR, getTodayIsoDate } from "@/lib/slots";

interface ReportData {
  summary: {
    totalAppointments: number;
    totalInvoices: number;
    totalRevenue: number;
    collectedRevenue: number;
    pendingRevenue: number;
  };
  sourceBreakdown: { name: string; count: number }[];
  statusBreakdown: { name: string; count: number }[];
  automationLogs: {
    id: string;
    channel: string;
    recipient: string;
    summary: string;
    status: string;
    createdAt: string;
  }[];
}

export function DentalAnalyticsPanel({
  activeDoctorId,
  activeDoctorName,
}: {
  activeDoctorId: string;
  activeDoctorName: string;
}) {
  const today = getTodayIsoDate();
  const [from, setFrom] = useState(addDaysIso(today, -30));
  const [to, setTo] = useState(addDaysIso(today, 30));
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cronFeedback, setCronFeedback] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    const res = await fetch(
      `/api/reports?doctorId=${encodeURIComponent(activeDoctorId)}&from=${from}&to=${to}`
    );
    if (res.ok) {
      const json = await res.json();
      setReport(json);
    }
    setLoading(false);
  }, [activeDoctorId, from, to]);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/reports?doctorId=${encodeURIComponent(activeDoctorId)}&from=${from}&to=${to}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json) setReport(json);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDoctorId, from, to]);

  const handleTriggerRundown = async () => {
    setCronFeedback(null);
    const res = await fetch("/api/cron/morning-rundown", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setCronFeedback(data.message);
      await loadReport();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--ink)]">
            Clinic Summary &amp; Downloads — {activeDoctorName}
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            See total visits, payments collected, and download a spreadsheet for your accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
          />
          <button
            type="button"
            onClick={handleTriggerRundown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <BellRinging size={15} className="text-[var(--accent)]" aria-hidden="true" />
            <span>Send 07:30 AM Doctor Summary</span>
          </button>
          <a
            href={`/api/reports?doctorId=${encodeURIComponent(activeDoctorId)}&from=${from}&to=${to}&format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <DownloadSimple size={15} aria-hidden="true" />
            <span>Download Excel / CSV</span>
          </a>
        </div>
      </div>

      {cronFeedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          {cronFeedback}
        </div>
      )}

      {loading || !report ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="font-mono text-[11px] text-[var(--ink-muted)] uppercase">
                Chair Visits
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--ink)] num-tabular">
                {report.summary.totalAppointments}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="font-mono text-[11px] text-[var(--ink-muted)] uppercase">
                Billed Value
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--ink)] num-tabular">
                {formatCurrencyINR(report.summary.totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="font-mono text-[11px] text-[var(--ink-muted)] uppercase">
                Collected
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[var(--accent)] num-tabular">
                {formatCurrencyINR(report.summary.collectedRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="font-mono text-[11px] text-[var(--ink-muted)] uppercase">
                Pending Balance
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-amber-600 num-tabular">
                {formatCurrencyINR(report.summary.pendingRevenue)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h4 className="text-xs font-semibold text-[var(--ink)] uppercase tracking-wider">
                Booking Channels (Website / WhatsApp / Reception)
              </h4>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.sourceBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h4 className="text-xs font-semibold text-[var(--ink)] uppercase tracking-wider">
                WhatsApp &amp; Morning Rundown Dispatch Log
              </h4>
              <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
                {report.automationLogs.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">No logs yet.</p>
                ) : (
                  report.automationLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                          {log.channel}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                          {log.recipient}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink)]">{log.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
