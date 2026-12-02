import { NextRequest, NextResponse } from "next/server";
import {
  getAvailableSlotsForDentist,
  makeSlotLockKey,
} from "@/lib/dental-queries";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { getTodayIsoDate } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expected = process.env.WHATSAPP_VERIFY_TOKEN || "lumina-dental-verify-2026";
  if (mode === "subscribe" && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({
    service: "Lumina Dental Meta WhatsApp Cloud API (v26.0) Webhook",
    flowVersion: "6.0",
    status: "READY",
  });
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const body = await req.json();
    const action = body.action || body?.data?.action;

    if (action === "FETCH_SLOTS") {
      const doctorId = body.doctor_id || body?.data?.doctor_id || "doc_endo_1";
      const appointmentDate =
        body.appointment_date || body?.data?.appointment_date || getTodayIsoDate();

      const [doctor, slots] = await Promise.all([
        prisma.doctor.findUnique({ where: { id: doctorId } }),
        getAvailableSlotsForDentist(doctorId, appointmentDate),
      ]);

      const openSlots = slots
        .filter((s) => s.available)
        .map((s) => ({
          id: s.timeSlot,
          title: `${s.timeSlot} (Operatory Open)`,
        }));

      return NextResponse.json({
        version: "3.0",
        screen: "SELECT_CHAIR_SLOT_CONFIRM",
        data: {
          doctor_label: doctor
            ? `${doctor.name} (${doctor.department})`
            : "Dental Specialist",
          appointment_date: appointmentDate,
          available_slots: openSlots,
        },
      });
    }

    if (action === "CONFIRM_BOOKING") {
      const doctorId = body.doctor_id || "doc_endo_1";
      const appointmentDate = body.appointment_date || getTodayIsoDate();
      const timeSlot = body.time_slot;
      const fullName = String(body.patient_name || "").trim();
      const phone = String(body.patient_phone || "").trim();
      const visitReason =
        String(body.visit_reason || "").trim() || "WhatsApp Dental Flow Booking";

      if (!timeSlot || !fullName || !phone) {
        return NextResponse.json(
          { error: "time_slot, patient_name, and patient_phone are required." },
          { status: 400 }
        );
      }

      const slotLockKey = makeSlotLockKey(doctorId, appointmentDate, timeSlot);
      const exists = await prisma.appointment.findUnique({ where: { slotLockKey } });
      if (exists) {
        return NextResponse.json(
          { error: "Operatory slot already booked. Choose another time." },
          { status: 409 }
        );
      }

      const patient = await prisma.patient.upsert({
        where: { phone },
        update: { fullName },
        create: {
          patientCode: `DEN-P${Math.floor(1000 + Math.random() * 9000)}`,
          fullName,
          phone,
          dentalChartJson: JSON.stringify({}),
        },
      });

      const referenceCode = `DEN-${Math.floor(1000 + Math.random() * 9000)}`;
      const created = await prisma.appointment.create({
        data: {
          referenceCode,
          doctorId,
          patientId: patient.id,
          appointmentDate,
          timeSlot,
          slotLockKey,
          visitReason,
          source: "WHATSAPP",
          status: "CONFIRMED",
        },
        include: { doctor: true, patient: true },
      });

      await prisma.automationLog.create({
        data: {
          channel: "WHATSAPP_FLOW",
          recipient: `${phone} (${fullName})`,
          doctorId,
          summary: `WhatsApp Flow v6.0 confirmed ${referenceCode} for ${appointmentDate} at ${timeSlot}.`,
          status: "DELIVERED",
        },
      });

      return NextResponse.json({
        version: "3.0",
        screen: "SUCCESS",
        booking: created,
      });
    }

    return NextResponse.json({ received: true, message: "Meta webhook acknowledged." });
  } catch (err) {
    console.error("POST /api/whatsapp/webhook error:", err);
    return NextResponse.json({ error: "WhatsApp flow processing failed" }, { status: 500 });
  }
}
