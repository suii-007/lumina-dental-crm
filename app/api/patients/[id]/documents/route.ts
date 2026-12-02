import { NextRequest, NextResponse } from "next/server";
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
    const body = await req.json();
    const { title, docType, summary, fileSize } = body as {
      title?: string;
      docType?: string;
      summary?: string;
      fileSize?: string;
    };

    if (!title?.trim()) {
      return NextResponse.json(
        { error: "Imaging / document title is required." },
        { status: 400 }
      );
    }

    const created = await prisma.patientDocument.create({
      data: {
        patientId,
        title: title.trim(),
        docType: docType || "IOPA X-Ray",
        uploadedAt: getTodayIsoDate(),
        fileSize: fileSize || "480 KB",
        fileUrl: "/api/documents/pending",
        summary: summary?.trim() || "Attached in operatory digital imaging vault.",
      },
    });

    const updated = await prisma.patientDocument.update({
      where: { id: created.id },
      data: { fileUrl: `/api/documents/${created.id}` },
    });

    return NextResponse.json({ document: updated }, { status: 201 });
  } catch (err) {
    console.error("POST /api/patients/[id]/documents error:", err);
    return NextResponse.json({ error: "Failed to attach dental scan" }, { status: 500 });
  }
}
