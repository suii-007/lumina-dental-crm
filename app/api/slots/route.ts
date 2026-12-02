import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlotsForDentist } from "@/lib/dental-queries";
import { getTodayIsoDate } from "@/lib/slots";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const doctorId = searchParams.get("doctorId");
    const date = searchParams.get("date") || getTodayIsoDate();

    if (!doctorId) {
      return NextResponse.json({ error: "doctorId is required" }, { status: 400 });
    }

    const slots = await getAvailableSlotsForDentist(doctorId, date);
    return NextResponse.json({ doctorId, date, slots });
  } catch (err) {
    console.error("GET /api/slots error:", err);
    return NextResponse.json({ error: "Failed to check operatory slots" }, { status: 500 });
  }
}
