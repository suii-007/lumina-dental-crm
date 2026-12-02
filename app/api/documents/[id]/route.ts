import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeededDatabase } from "@/lib/seed-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSeededDatabase();
    const { id } = await context.params;
    const doc = await prisma.patientDocument.findUnique({
      where: { id },
      include: { patient: true },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const safeName = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const content = [
      "LUMINA DENTAL & IMPLANT CENTRE — DENTAL IMAGING & DOCUMENT RECORD",
      "==================================================================",
      `Document Title  : ${doc.title}`,
      `Document Type   : ${doc.docType}`,
      `Patient Name    : ${doc.patient.fullName} (${doc.patient.patientCode})`,
      `Uploaded Date   : ${doc.uploadedAt}`,
      `File Size       : ${doc.fileSize}`,
      "",
      "CLINICAL / RADIOLOGIC SUMMARY:",
      doc.summary || "Stored in encrypted clinic document vault.",
      "",
      "Generated via Lumina Dental CRM Vault (Production storage: AWS S3 / R2 Signed URL).",
    ].join("\n");

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}.txt"`,
      },
    });
  } catch (err) {
    console.error("GET /api/documents/[id] error:", err);
    return NextResponse.json({ error: "Failed to retrieve document" }, { status: 500 });
  }
}
