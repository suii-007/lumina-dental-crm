import { NextRequest, NextResponse } from "next/server";
import { getStaffSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";
import type { UserRole } from "@/lib/types";

export async function GET() {
  const session = await getStaffSession();
  return NextResponse.json({ session });
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const body = await req.json();
    const { role, doctorId } = body as { role?: UserRole; doctorId?: string };

    const validRoles: UserRole[] = ["DOCTOR", "RECEPTION", "BILLING", "ADMIN"];
    const safeRole: UserRole = validRoles.includes(role as UserRole)
      ? (role as UserRole)
      : "DOCTOR";

    let label = "Clinic Front Desk";
    let safeDoctorId = doctorId ?? "doc_endo_1";

    const doc = await prisma.doctor.findUnique({ where: { id: safeDoctorId } });
    if (doc) {
      safeDoctorId = doc.id;
      label =
        safeRole === "DOCTOR"
          ? `${doc.name} (${doc.department})`
          : `${safeRole} • Viewing ${doc.name}`;
    }

    const sessionPayload = {
      role: safeRole,
      doctorId: safeDoctorId,
      label,
    };

    const res = NextResponse.json({ session: sessionPayload });
    res.cookies.set(
      SESSION_COOKIE_NAME,
      encodeURIComponent(JSON.stringify(sessionPayload)),
      {
        httpOnly: false,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "lax",
      }
    );
    return res;
  } catch (err) {
    console.error("POST /api/auth/session error:", err);
    return NextResponse.json({ error: "Failed to switch dental session" }, { status: 500 });
  }
}
