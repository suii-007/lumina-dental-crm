"use client";

import React, { useState } from "react";
import { CheckCircle, Plus, Printer, Trash } from "@phosphor-icons/react";
import { formatCurrencyINR } from "@/lib/slots";
import type { InvoiceLineItem, InvoiceRecord } from "@/lib/types";

const DENTAL_PROCEDURE_PRESETS: InvoiceLineItem[] = [
  { description: "RVG Digital IOPA X-Ray", tooth: "#46", qty: 1, unitPrice: 400 },
  { description: "OPG Panoramic Radiograph", tooth: "Full Arch", qty: 1, unitPrice: 1200 },
  { description: "Ultrasonic Scaling & Air-Polish", tooth: "Full Mouth", qty: 1, unitPrice: 1800 },
  { description: "Composite Tooth-Colored Restoration", tooth: "#15", qty: 1, unitPrice: 2200 },
  { description: "Rotary Root Canal Treatment (Molar)", tooth: "#46", qty: 1, unitPrice: 6500 },
  { description: "CAD/CAM Zirconia Crown", tooth: "#46", qty: 1, unitPrice: 11500 },
  { description: "Titanium Implant (Fixture + Abutment)", tooth: "#26", qty: 1, unitPrice: 28000 },
  { description: "Wisdom Tooth Surgical Disimpaction", tooth: "#48", qty: 1, unitPrice: 5500 },
];

export function DentalInvoicePanel({
  patientId,
  patientName,
  patientCode,
  doctorId,
  doctorName,
  department,
  defaultFee,
  onInvoiceCreated,
}: {
  patientId: string;
  patientName: string;
  patientCode?: string;
  doctorId: string;
  doctorName: string;
  department?: string;
  defaultFee: number;
  onInvoiceCreated?: () => Promise<void> | void;
}) {
  const [items, setItems] = useState<InvoiceLineItem[]>([
    {
      description: `Dental Specialist Consultation (${department ?? "OPD"})`,
      tooth: "Exam",
      qty: 1,
      unitPrice: defaultFee,
    },
  ]);
  const [taxRate, setTaxRate] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(defaultFee);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedInvoice, setSavedInvoice] = useState<{
    invoiceNumber: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
  } | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0),
    0
  );
  const tax = Math.round((subtotal * Number(taxRate || 0)) / 100);
  const total = subtotal + tax;

  const addItem = (preset?: InvoiceLineItem) => {
    setItems((prev) => [
      ...prev,
      preset
        ? { ...preset }
        : { description: "", tooth: "", qty: 1, unitPrice: 0 },
    ]);
  };

  const updateItem = (
    idx: number,
    field: keyof InvoiceLineItem,
    value: string | number
  ) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              [field]:
                field === "description" || field === "tooth"
                  ? String(value)
                  : Number(value) || 0,
            }
          : item
      )
    );
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveInvoice = async () => {
    setErrorMsg(null);
    if (items.length === 0 || items.every((i) => !i.description.trim())) {
      setErrorMsg("Add at least one itemized dental procedure.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          doctorId,
          lineItems: items,
          taxRate,
          paidAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to save dental invoice.");
        return;
      }
      if (data?.invoice?.invoiceNumber) {
        setSavedInvoice({
          invoiceNumber: data.invoice.invoiceNumber,
          totalAmount: data.invoice.totalAmount,
          paidAmount: data.invoice.paidAmount,
          status: data.invoice.status,
        });
        await onInvoiceCreated?.();
      }
    } catch {
      setErrorMsg("Network error while creating digital dental invoice.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <p className="font-mono text-xs text-[var(--accent)] uppercase tracking-wider">
            Lumina Dental &amp; Implant Centre
          </p>
          <h3 className="mt-1 text-xl font-semibold text-[var(--ink)]">
            Patient Bill &amp; Receipt
          </h3>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Patient: <strong className="text-[var(--ink)]">{patientName}</strong>{" "}
            {patientCode ? `(${patientCode})` : ""} • Dentist:{" "}
            <strong className="text-[var(--ink)]">{doctorName}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          <Printer size={15} weight="regular" aria-hidden="true" />
          <span>Print / PDF</span>
        </button>
      </div>

      {/* Quick Dental Procedure Presets */}
      <div className="no-print space-y-2">
        <span className="block text-[11px] font-medium text-[var(--ink-muted)]">
          Quick Add Dental Procedures
        </span>
        <div className="flex flex-wrap gap-1.5">
          {DENTAL_PROCEDURE_PRESETS.map((preset) => (
            <button
              key={preset.description}
              type="button"
              onClick={() => addItem(preset)}
              className="rounded-full border border-[var(--border)] bg-[var(--canvas)] px-3 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              + {preset.description} ({formatCurrencyINR(preset.unitPrice)})
            </button>
          ))}
        </div>
      </div>

      {/* Line Items Table */}
      <div className="space-y-2.5">
        <div className="hidden grid-cols-12 gap-2 px-1 font-mono text-[10px] font-medium text-[var(--ink-muted)] uppercase sm:grid">
          <span className="col-span-5">Procedure / Material</span>
          <span className="col-span-2">Tooth #</span>
          <span className="col-span-2">Qty</span>
          <span className="col-span-2">Unit (INR)</span>
          <span className="col-span-1 text-right">Del</span>
        </div>

        {items.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-2.5 sm:grid-cols-12 sm:items-center"
          >
            <input
              type="text"
              placeholder="Procedure description"
              value={item.description}
              onChange={(e) => updateItem(idx, "description", e.target.value)}
              className="sm:col-span-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
            />
            <input
              type="text"
              placeholder="#46"
              value={item.tooth ?? ""}
              onChange={(e) => updateItem(idx, "tooth", e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
            />
            <input
              type="number"
              min={1}
              value={item.qty}
              onChange={(e) => updateItem(idx, "qty", e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
            />
            <input
              type="number"
              min={0}
              value={item.unitPrice}
              onChange={(e) => updateItem(idx, "unitPrice", e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
            />
            <div className="flex justify-end sm:col-span-1">
              <button
                type="button"
                aria-label="Remove line item"
                onClick={() => removeItem(idx)}
                className="no-print rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => addItem()}
          className="no-print inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
        >
          <Plus size={14} aria-hidden="true" />
          <span>Add Custom Procedure Line</span>
        </button>
      </div>

      {/* Tax, Paid Amount, Summary */}
      <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
            GST / Tax (%)
          </label>
          <input
            type="number"
            min={0}
            max={28}
            value={taxRate}
            onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
            Amount Collected (INR)
          </label>
          <input
            type="number"
            min={0}
            value={paidAmount}
            onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
          />
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3 text-right">
          <div className="text-[11px] text-[var(--ink-muted)]">
            Subtotal {formatCurrencyINR(subtotal)} + Tax {formatCurrencyINR(tax)}
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold text-[var(--ink)] num-tabular">
            Total {formatCurrencyINR(total)}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {savedInvoice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle size={17} weight="fill" aria-hidden="true" />
          <span>
            Saved Invoice <strong>{savedInvoice.invoiceNumber}</strong> • Total{" "}
            {formatCurrencyINR(savedInvoice.totalAmount)} ({savedInvoice.status})
          </span>
        </div>
      )}

      <div className="no-print flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveInvoice}
          className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {saving ? "Generating Receipt..." : "Issue Digital Dental Invoice"}
        </button>
      </div>
    </div>
  );
}

export function DentalInvoiceLedgerTable({
  invoices,
}: {
  invoices: InvoiceRecord[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] px-5 py-3.5">
        <h3 className="text-sm font-semibold text-[var(--ink)]">
          Past Bills for This Doctor ({invoices.length})
        </h3>
      </div>

      {invoices.length === 0 ? (
        <p className="p-6 text-center text-xs text-[var(--ink-muted)]">
          No dental invoices recorded for this specialist yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--canvas)] font-mono text-[10px] text-[var(--ink-muted)] uppercase">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Procedures</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[var(--surface-subtle)]/50">
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--accent)]">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--ink)]">{inv.patientName}</div>
                    <div className="font-mono text-[10px] text-[var(--ink-muted)]">
                      {inv.patientCode}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-muted)]">
                    {inv.lineItems
                      .map((l) => `${l.description}${l.tooth ? ` (${l.tooth})` : ""}`)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--ink)] num-tabular">
                    {formatCurrencyINR(inv.totalAmount)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--ink-muted)] num-tabular">
                    {formatCurrencyINR(inv.paidAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        inv.status === "PAID"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : inv.status === "PARTIAL"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
