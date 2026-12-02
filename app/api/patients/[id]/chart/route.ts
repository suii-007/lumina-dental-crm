import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import { getTodayIsoDate } from "@/lib/slots";
import type { DentalChartMap, ToothCondition } from "@/lib/types";

const VALID_CONDITIONS: ToothCondition[] = [
  "HEALTHY",
  "CARIES",
  "RCT_DONE",
  "CROWN",
  "IMPLANT",
  "EXTRACTION_PLANNED",
  "MISSING",
  "SCALING_NEEDED",
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeededDatabase();
    const { id: patientId } = await context.params;
    const body = await req.json();
    const { tooth, status, note } = body as {
      tooth?: string;
      status?: ToothCondition;
      note?: string;
    };

    if (!tooth || !status || !VALID_CONDITIONS.includes(status)) {
      return NextResponse.json(
        { error: "Valid FDI tooth number and condition status are required." },
        { status: 400 }
      );
    }

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) {
      return NextResponse.json({ error: "Patient not found." }, { status: 404 });
    }

    let currentChart: DentalChartMap = {};
    if (patient.dentalChartJson) {
      try {
        currentChart = JSON.parse(patient.dentalChartJson) as DentalChartMap;
      } catch {
        currentChart = {};
      }
    }

    if (status === "HEALTHY" && !note?.trim()) {
      delete currentChart[tooth];
    } else {
      currentChart[tooth] = {
        status,
        note: note?.trim() || undefined,
        updatedAt: getTodayIsoDate(),
      };
    }

    await prisma.patient.update({
      where: { id: patientId },
      data: {
        dentalChartJson: JSON.stringify(currentChart),
      },
    });

    return NextResponse.json({ dentalChart: currentChart });
  } catch (err) {
    console.error("PATCH /api/patients/[id]/chart error:", err);
    return NextResponse.json({ error: "Failed to update FDI tooth chart" }, { status: 500 });
  }
}
