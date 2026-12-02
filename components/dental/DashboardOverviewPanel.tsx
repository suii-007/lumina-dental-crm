"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarCheck,
  CheckCircle,
  Clock,
  XCircle,
} from "@phosphor-icons/react";
import type { DashboardOverviewStats } from "@/lib/types";

export function DashboardOverviewPanel({
  stats,
  onSelectKpiFilter,
}: {
  stats: DashboardOverviewStats;
  onSelectKpiFilter?: (statusKey: string) => void;
}) {
  const kpiCards = [
    {
      label: "Total Appointments",
      value: stats.totalAppointments,
      icon: CalendarCheck,
      badgeBg: "bg-blue-600 text-white shadow-blue-600/20",
      filter: "ALL",
    },
    {
      label: "Pending",
      value: stats.pendingCount,
      icon: Clock,
      badgeBg: "bg-amber-500 text-white shadow-amber-500/20",
      filter: "BOOKED",
    },
    {
      label: "Confirmed",
      value: stats.confirmedCount + stats.completedCount,
      icon: CheckCircle,
      badgeBg: "bg-emerald-500 text-white shadow-emerald-500/20",
      filter: "CONFIRMED",
    },
    {
      label: "Cancelled",
      value: stats.cancelledCount,
      icon: XCircle,
      badgeBg: "bg-rose-500 text-white shadow-rose-500/20",
      filter: "CANCELLED",
    },
  ];

  const nonZeroStatus = stats.statusSeries.some((s) => s.value > 0)
    ? stats.statusSeries
    : [
        { name: "Pending", value: 1, color: "#F59E0B" },
        { name: "Confirmed", value: 2, color: "#2563EB" },
        { name: "Completed", value: 1, color: "#0D9488" },
      ];

  return (
    <div className="space-y-5">
      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onSelectKpiFilter?.(card.filter)}
              className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-800"
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-md ${card.badgeBg}`}
              >
                <Icon size={24} weight="fill" aria-hidden="true" />
              </span>
              <div>
                <div className="font-mono text-2xl font-bold tracking-tight text-[var(--ink)] num-tabular">
                  {card.value}
                </div>
                <div className="text-xs font-medium text-[var(--ink-muted)]">
                  {card.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Charts Row: Appointments Overview (Bar) + Appointment Status (Donut) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Appointments Overview
            </h3>
            <span className="text-xs text-[var(--ink-muted)]">Monthly Visits</span>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlySeries} barSize={22}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.25)"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  fontSize={11}
                  tick={{ fill: "#64748b" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  fontSize={11}
                  tick={{ fill: "#64748b" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(59, 130, 246, 0.08)" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="appointments"
                  fill="#4F7CF6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Appointment Status
            </h3>
            <span className="text-xs text-[var(--ink-muted)]">Live Breakdown</span>
          </div>

          <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
            <div className="h-52 w-52 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroStatus}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {nonZeroStatus.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="w-full space-y-2.5 text-xs">
              {stats.statusSeries.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-[var(--ink)]">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[var(--ink-muted)] num-tabular">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
