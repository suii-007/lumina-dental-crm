import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import { getInvoicesForDentist } from "@/lib/dental-queries";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";

export async function GET(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const session = await getStaffSession();
    const { searchParams } = new URL(req.url);
    const requestedDoctorId = searchParams.get("doctorId");
    const doctorId = resolveEffectiveDoctorId(session, requestedDoctorId) ?? undefined;
    const invoices = await getInvoicesForDentist(doctorId);
    return NextResponse.json({ doctorId, invoices });
  } catch (err) {
    console.error("GET /api/invoices error:", err);
    return NextResponse.json({ error: "Failed to load dental invoices" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const session = await getStaffSession();
    const body = await req.json();
    const {
      patientId,
      doctorId: requestedDoctorId,
      lineItems,
      taxRate = 0,
      paidAmount = 0,
    } = body as {
      patientId?: string;
      doctorId?: string;
      lineItems?: { description: string; tooth?: string; qty: number; unitPrice: number }[];
      taxRate?: number;
      paidAmount?: number;
    };

    const doctorId = resolveEffectiveDoctorId(session, requestedDoctorId);

    if (!patientId || !doctorId || !Array.isArray(lineItems) || lineItems.length === 0) {
      return NextResponse.json(
        { error: "patientId, doctorId, and at least one dental procedure item are required." },
        { status: 400 }
      );
    }

    const sanitizedItems = lineItems
      .filter((i) => i.description && i.qty > 0)
      .map((i) => ({
        description: String(i.description).trim(),
        tooth: i.tooth ? String(i.tooth).trim() : undefined,
        qty: Number(i.qty) || 1,
        unitPrice: Number(i.unitPrice) || 0,
      }));

    if (sanitizedItems.length === 0) {
      return NextResponse.json({ error: "No valid dental billing lines provided." }, { status: 400 });
    }

    const subtotal = sanitizedItems.reduce(
      (sum, item) => sum + item.qty * item.unitPrice,
      0
    );
    const safeTaxRate = Number(taxRate) || 0;
    const taxAmount = Math.round((subtotal * safeTaxRate) / 100);
    const totalAmount = subtotal + taxAmount;
    const safePaidAmount = Math.max(0, Number(paidAmount) || 0);
    const status =
      safePaidAmount >= totalAmount
        ? "PAID"
        : safePaidAmount > 0
        ? "PARTIAL"
        : "PENDING";

    const invoiceNumber = `DINV-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        patientId,
        doctorId,
        lineItemsJson: JSON.stringify(sanitizedItems),
        subtotal,
        taxRate: safeTaxRate,
        taxAmount,
        totalAmount,
        paidAmount: safePaidAmount,
        status,
      },
      include: { patient: true, doctor: true },
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    console.error("POST /api/invoices error:", err);
    return NextResponse.json({ error: "Failed to create dental invoice" }, { status: 500 });
  }
}
