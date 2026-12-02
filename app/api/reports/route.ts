import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { addDaysIso, getTodayIsoDate } from "@/lib/slots";

export async function GET(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const session = await getStaffSession();
    const { searchParams } = new URL(req.url);
    const requestedDoctorId = searchParams.get("doctorId");
    const today = getTodayIsoDate();
    const from = searchParams.get("from") || addDaysIso(today, -30);
    const to = searchParams.get("to") || addDaysIso(today, 30);
    const format = searchParams.get("format") || "json";

    const doctorId = resolveEffectiveDoctorId(session, requestedDoctorId) ?? undefined;

    const [appointments, invoices, automationLogs] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          ...(doctorId ? { doctorId } : {}),
          appointmentDate: { gte: from, lte: to },
        },
        include: { doctor: true, patient: true },
        orderBy: [{ appointmentDate: "asc" }, { timeSlot: "asc" }],
      }),
      prisma.invoice.findMany({
        where: {
          ...(doctorId ? { doctorId } : {}),
          issuedAt: {
            gte: new Date(`${from}T00:00:00Z`),
            lte: new Date(`${to}T23:59:59Z`),
          },
        },
        include: { doctor: true, patient: true },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.automationLog.findMany({
        where: doctorId ? { doctorId } : undefined,
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
    ]);

    if (format === "csv") {
      const escapeCsv = (val: string | number | null | undefined) =>
        `"${String(val ?? "").replace(/"/g, '""')}"`;

      const header = [
        "Type",
        "Reference",
        "Date",
        "Slot",
        "Dentist",
        "Specialty",
        "Patient",
        "Mobile",
        "Tooth / Focus",
        "Source",
        "Status",
        "Amount_INR",
      ].join(",");

      const apptLines = appointments.map((a) =>
        [
          "CHAIR_APPT",
          a.referenceCode,
          a.appointmentDate,
          a.timeSlot,
          a.doctor.name,
          a.doctor.department,
          a.patient.fullName,
          a.patient.phone,
          a.toothFocus || a.visitReason,
          a.source,
          a.status,
          a.doctor.consultFee,
        ]
          .map(escapeCsv)
          .join(",")
      );

      const invLines = invoices.map((inv) =>
        [
          "DENTAL_INVOICE",
          inv.invoiceNumber,
          inv.issuedAt.toISOString().slice(0, 10),
          "-",
          inv.doctor.name,
          inv.doctor.department,
          inv.patient.fullName,
          inv.patient.phone,
          "Procedures",
          "BILLING",
          inv.status,
          inv.totalAmount,
        ]
          .map(escapeCsv)
          .join(",")
      );

      const csv = [header, ...apptLines, ...invLines].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="lumina-dental-report-${from}-to-${to}.csv"`,
        },
      });
    }

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const collectedRevenue = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
    const pendingRevenue = Math.max(0, totalRevenue - collectedRevenue);

    const bySourceMap = new Map<string, number>();
    const byStatusMap = new Map<string, number>();
    for (const a of appointments) {
      bySourceMap.set(a.source, (bySourceMap.get(a.source) ?? 0) + 1);
      byStatusMap.set(a.status, (byStatusMap.get(a.status) ?? 0) + 1);
    }

    return NextResponse.json({
      doctorId,
      from,
      to,
      summary: {
        totalAppointments: appointments.length,
        totalInvoices: invoices.length,
        totalRevenue,
        collectedRevenue,
        pendingRevenue,
      },
      sourceBreakdown: Array.from(bySourceMap.entries()).map(([name, count]) => ({
        name,
        count,
      })),
      statusBreakdown: Array.from(byStatusMap.entries()).map(([name, count]) => ({
        name,
        count,
      })),
      automationLogs,
    });
  } catch (err) {
    console.error("GET /api/reports error:", err);
    return NextResponse.json({ error: "Failed to generate dental report" }, { status: 500 });
  }
}
