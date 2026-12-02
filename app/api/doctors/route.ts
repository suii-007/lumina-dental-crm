import { NextRequest, NextResponse } from "next/server";
import { getActiveDentists } from "@/lib/dental-queries";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get("department") ?? undefined;
    const doctors = await getActiveDentists(department);
    return NextResponse.json({ doctors });
  } catch (err) {
    console.error("GET /api/doctors error:", err);
    return NextResponse.json({ error: "Failed to load dental specialists" }, { status: 500 });
  }
}
