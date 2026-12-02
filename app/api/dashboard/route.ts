import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import {
  getAllPatientsDirectory,
  getDashboardOverview,
} from "@/lib/dental-queries";
import { ensureSeededDatabase } from "@/lib/seed-data";

export async function GET(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const session = await getStaffSession();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "doctor";
    const requestedDoctorId = searchParams.get("doctorId");

    const effectiveDoctorId =
      scope === "all" && session.role !== "DOCTOR"
        ? undefined
        : resolveEffectiveDoctorId(session, requestedDoctorId) ?? undefined;

    const [overview, patients] = await Promise.all([
      getDashboardOverview(effectiveDoctorId),
      getAllPatientsDirectory(),
    ]);

    return NextResponse.json({
      overview,
      patients,
      doctorId: effectiveDoctorId ?? null,
    });
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json(
      { error: "Failed to load clinic dashboard overview" },
      { status: 500 }
    );
  }
}
