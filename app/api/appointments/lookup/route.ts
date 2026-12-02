import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";

export async function GET(req: NextRequest) {
  try {
    await ensureSeededDatabase();
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("query")?.trim();

    if (!query) {
      return NextResponse.json(
        { error: "Provide a booking reference (DEN-XXXX) or registered mobile number." },
        { status: 400 }
      );
    }

    const normalizedDigits = query.replace(/\D/g, "");
    const upper = query.toUpperCase();

    const matches = await prisma.appointment.findMany({
      where: {
        OR: [
          { referenceCode: upper },
          { patient: { phone: { contains: query } } },
          ...(normalizedDigits.length >= 6
            ? [{ patient: { phone: { contains: normalizedDigits.slice(-10) } } }]
            : []),
        ],
      },
      include: {
        doctor: true,
        patient: true,
      },
      orderBy: [{ appointmentDate: "desc" }, { createdAt: "desc" }],
      take: 10,
    });

    return NextResponse.json({ appointments: matches });
  } catch (err) {
    console.error("GET /api/appointments/lookup error:", err);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
