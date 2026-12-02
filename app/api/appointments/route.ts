import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import {
  getDentistMorningAppointments,
  makeSlotLockKey,
} from "@/lib/dental-queries";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { getTodayIsoDate } from "@/lib/slots";

export async function GET(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const session = await getStaffSession();
    const { searchParams } = new URL(req.url);
    const requestedDoctorId = searchParams.get("doctorId");
    const date = searchParams.get("date") || getTodayIsoDate();

    const doctorId = resolveEffectiveDoctorId(session, requestedDoctorId);
    if (!doctorId) {
      return NextResponse.json({ error: "No dentist context resolved" }, { status: 400 });
    }

    const appointments = await getDentistMorningAppointments({
      doctorId,
      appointmentDate: date,
    });

    return NextResponse.json({ doctorId, date, appointments, session });
  } catch (err) {
    console.error("GET /api/appointments error:", err);
    return NextResponse.json({ error: "Failed to load dental schedule" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const body = await req.json();
    const {
      doctorId,
      appointmentDate,
      timeSlot,
      fullName,
      phone,
      age,
      gender,
      visitReason,
      toothFocus,
      source = "WEBSITE",
    } = body as {
      doctorId?: string;
      appointmentDate?: string;
      timeSlot?: string;
      fullName?: string;
      phone?: string;
      age?: number;
      gender?: string;
      visitReason?: string;
      toothFocus?: string;
      source?: string;
    };

    if (!doctorId || !appointmentDate || !timeSlot || !fullName?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { error: "Dentist, date, operatory slot, patient name, and mobile number are required." },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim();
    const cleanName = fullName.trim();
    const slotLockKey = makeSlotLockKey(doctorId, appointmentDate, timeSlot);

    const existingLock = await prisma.appointment.findUnique({
      where: { slotLockKey },
    });
    if (existingLock) {
      return NextResponse.json(
        { error: "That operatory slot was just reserved. Please select another time." },
        { status: 409 }
      );
    }

    const patient = await prisma.patient.upsert({
      where: { phone: cleanPhone },
      update: {
        fullName: cleanName,
        ...(age ? { age: Number(age) } : {}),
        ...(gender ? { gender } : {}),
      },
      create: {
        patientCode: `DEN-P${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: cleanName,
        phone: cleanPhone,
        age: age ? Number(age) : null,
        gender: gender || null,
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
        visitReason: visitReason?.trim() || "Dental Checkup & Consultation",
        toothFocus: toothFocus?.trim() || null,
        source,
        status: "BOOKED",
      },
      include: {
        doctor: true,
        patient: true,
      },
    });

    await prisma.automationLog.create({
      data: {
        channel: source === "WHATSAPP" ? "WHATSAPP_FLOW" : "WEBSITE_BOOKING",
        recipient: `${patient.phone} (${patient.fullName})`,
        doctorId,
        summary: `Chair booking ${created.referenceCode} locked for ${appointmentDate} at ${timeSlot} with ${created.doctor.name}.`,
        status: "DELIVERED",
      },
    });

    return NextResponse.json({ appointment: created }, { status: 201 });
  } catch (err: unknown) {
    console.error("POST /api/appointments error:", err);
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Slot already booked for this dentist. Choose another slot." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Failed to create dental booking" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const body = await req.json();
    const { id, status, appointmentDate, timeSlot } = body as {
      id?: string;
      status?: string;
      appointmentDate?: string;
      timeSlot?: string;
    };

    if (!id) {
      return NextResponse.json({ error: "Appointment id is required" }, { status: 400 });
    }

    const current = await prisma.appointment.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const nextDate = appointmentDate ?? current.appointmentDate;
    const nextSlot = timeSlot ?? current.timeSlot;
    const nextStatus = status ?? current.status;

    const nextSlotLockKey =
      nextStatus === "CANCELLED"
        ? null
        : makeSlotLockKey(current.doctorId, nextDate, nextSlot);

    if (nextSlotLockKey && nextSlotLockKey !== current.slotLockKey) {
      const collision = await prisma.appointment.findUnique({
        where: { slotLockKey: nextSlotLockKey },
      });
      if (collision) {
        return NextResponse.json(
          { error: "Target operatory slot is already occupied." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: nextStatus,
        appointmentDate: nextDate,
        timeSlot: nextSlot,
        slotLockKey: nextSlotLockKey,
      },
      include: { doctor: true, patient: true },
    });

    return NextResponse.json({ appointment: updated });
  } catch (err) {
    console.error("PATCH /api/appointments error:", err);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}
