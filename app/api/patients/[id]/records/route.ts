import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { getTodayIsoDate } from "@/lib/slots";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeededDatabase();
    const { id: patientId } = await context.params;
    const session = await getStaffSession();
    const body = await req.json();

    const {
      doctorId: requestedDoctorId,
      visitDate,
      toothNumber,
      diagnosis,
      procedureDone,
      prescription,
      notes,
      bp,
      hr,
      rbs,
      painVas,
    } = body as {
      doctorId?: string;
      visitDate?: string;
      toothNumber?: string;
      diagnosis?: string;
      procedureDone?: string;
      prescription?: string;
      notes?: string;
      bp?: string;
      hr?: string;
      rbs?: string;
      painVas?: string;
    };

    if (!diagnosis?.trim() || !prescription?.trim()) {
      return NextResponse.json(
        { error: "Dental diagnosis and prescription are required." },
        { status: 400 }
      );
    }

    const doctorId =
      resolveEffectiveDoctorId(session, requestedDoctorId) ?? "doc_endo_1";

    const vitalsObj =
      bp || hr || rbs || painVas
        ? {
            bp: bp || "120/78 mmHg",
            hr: hr || "72 bpm",
            rbs: rbs || "98 mg/dL",
            painVas: painVas || "2/10",
          }
        : null;

    const record = await prisma.medicalRecord.create({
      data: {
        patientId,
        doctorId,
        visitDate: visitDate || getTodayIsoDate(),
        toothNumber: toothNumber?.trim() || null,
        diagnosis: diagnosis.trim(),
        procedureDone: procedureDone?.trim() || null,
        prescription: prescription.trim(),
        notes: notes?.trim() || null,
        vitals: vitalsObj ? JSON.stringify(vitalsObj) : null,
      },
      include: { doctor: true },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    console.error("POST /api/patients/[id]/records error:", err);
    return NextResponse.json({ error: "Failed to save dental clinical note" }, { status: 500 });
  }
}
