import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { getTodayIsoDate } from "@/lib/slots";

export async function POST() {
  try {
    await ensureSeededDatabase();
    const today = getTodayIsoDate();

    const doctors = await prisma.doctor.findMany({
      where: { isActive: true },
      include: {
        appointments: {
          where: { appointmentDate: today, status: { not: "CANCELLED" } },
          include: { patient: true },
        },
      },
    });

    const dispatched: { doctor: string; count: number }[] = [];

    for (const doc of doctors) {
      if (doc.appointments.length === 0) continue;
      await prisma.automationLog.create({
        data: {
          channel: "MORNING_RUNDOWN",
          recipient: `${doc.name} (${doc.chamberNo ?? "Operatory"})`,
          doctorId: doc.id,
          summary: `07:30 AM Dentist Rundown triggered: ${doc.appointments.length} chair appointment(s) scheduled for ${today}.`,
          status: "DELIVERED",
        },
      });
      dispatched.push({ doctor: doc.name, count: doc.appointments.length });
    }

    return NextResponse.json({
      date: today,
      dispatched,
      message: `Dispatched morning rundown across ${dispatched.length} dental specialist(s).`,
    });
  } catch (err) {
    console.error("POST /api/cron/morning-rundown error:", err);
    return NextResponse.json({ error: "Cron dispatch failed" }, { status: 500 });
  }
}
