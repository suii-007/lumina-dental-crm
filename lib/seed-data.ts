import { prisma } from "./prisma";
import { addDaysIso, getTodayIsoDate } from "./slots";

let seedPromise: Promise<void> | null = null;

export async function ensureSeededDatabase(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const doctorCount = await prisma.doctor.count();
  if (doctorCount > 0) return;

  const today = getTodayIsoDate();
  const tomorrow = addDaysIso(today, 1);

  const doctors = [
    {
      id: "doc_endo_1",
      name: "Dr. Kavya Nair",
      department: "Root Canal & General Care",
      qualification: "MDS • Endodontics & Preventive Care",
      chamberNo: "Room 01",
      consultFee: 700,
      opdTimings: "09:00 AM - 05:30 PM",
      experienceYears: 14,
      bio: "Gentle root canal treatments, tooth pain relief, fillings, and routine dental checkups.",
      isActive: true,
    },
    {
      id: "doc_ortho_1",
      name: "Dr. Rohan Deshmukh",
      department: "Braces & Aligners",
      qualification: "MDS • Orthodontics & Smile Alignment",
      chamberNo: "Room 02",
      consultFee: 800,
      opdTimings: "09:30 AM - 05:30 PM",
      experienceYears: 12,
      bio: "Clear aligners, modern braces, kids bite guidance, and smile alignment.",
      isActive: true,
    },
    {
      id: "doc_imp_1",
      name: "Dr. Vikramaditya Rao",
      department: "Implants & Oral Surgery",
      qualification: "MDS • Implantology & Oral Surgery",
      chamberNo: "Room 03",
      consultFee: 1000,
      opdTimings: "09:00 AM - 04:30 PM",
      experienceYears: 17,
      bio: "Dental implants, crowns, gum care, and painless wisdom tooth removal.",
      isActive: true,
    },
  ];

  await prisma.doctor.createMany({ data: doctors });

  const patients = [
    {
      id: "pat_d1",
      patientCode: "DEN-P2041",
      fullName: "Raghavendra Hegde",
      phone: "+91 98450 22190",
      age: 44,
      gender: "Male",
      bloodGroup: "O+",
      allergies: "Penicillin (rash), NSAID sensitivity",
      chronicHistory: "Type 2 Diabetes (HbA1c 6.9%) • Mild Bruxism",
      dentalChartJson: JSON.stringify({
        "46": { status: "CARIES", note: "Deep cavity approaching nerve", updatedAt: today },
        "36": { status: "RCT_DONE", note: "Root canal done; crown intact", updatedAt: "2023-11-12" },
        "38": { status: "EXTRACTION_PLANNED", note: "Impacted wisdom tooth", updatedAt: today },
        "11": { status: "HEALTHY", note: "Minor edge wear", updatedAt: today },
      }),
    },
    {
      id: "pat_d2",
      patientCode: "DEN-P2042",
      fullName: "Nandini Subramanian",
      phone: "+91 98801 44712",
      age: 29,
      gender: "Female",
      bloodGroup: "B+",
      allergies: "No known drug allergies",
      chronicHistory: "Mild crowding lower front teeth • Clear aligner plan",
      dentalChartJson: JSON.stringify({
        "12": { status: "HEALTHY", note: "Slight rotation", updatedAt: today },
        "21": { status: "HEALTHY", note: "Aligner tracking check", updatedAt: today },
        "18": { status: "MISSING", note: "Removed 2022", updatedAt: "2022-08-09" },
        "28": { status: "MISSING", note: "Removed 2022", updatedAt: "2022-08-09" },
      }),
    },
    {
      id: "pat_d3",
      patientCode: "DEN-P2043",
      fullName: "Col. Suresh Nair (Retd.)",
      phone: "+91 99002 61384",
      age: 63,
      gender: "Male",
      bloodGroup: "A+",
      allergies: "Sulfa drugs",
      chronicHistory: "Blood pressure (Amlodipine 5mg) • Aspirin 75mg",
      dentalChartJson: JSON.stringify({
        "16": { status: "IMPLANT", note: "Implant placed 2024", updatedAt: "2024-06-14" },
        "26": { status: "MISSING", note: "Planned for guided implant", updatedAt: today },
        "45": { status: "CROWN", note: "Zirconia crown", updatedAt: "2025-01-20" },
        "31": { status: "SCALING_NEEDED", note: "Needs cleaning", updatedAt: today },
      }),
    },
    {
      id: "pat_d4",
      patientCode: "DEN-P2044",
      fullName: "Aarav Joshi",
      phone: "+91 97412 88510",
      age: 9,
      gender: "Male",
      bloodGroup: "AB+",
      allergies: "No known allergies",
      chronicHistory: "Kids preventive care",
      dentalChartJson: JSON.stringify({
        "16": { status: "CARIES", note: "Small molar cavity", updatedAt: today },
        "26": { status: "HEALTHY", note: "Protective sealant advised", updatedAt: today },
      }),
    },
    {
      id: "pat_d5",
      patientCode: "DEN-P2045",
      fullName: "Meera Krishnamurthy",
      phone: "+91 98455 77102",
      age: 35,
      gender: "Female",
      bloodGroup: "O-",
      allergies: "Latex sensitivity (use nitrile gloves)",
      chronicHistory: "Sensitive gums • Post-braces retainer",
      dentalChartJson: JSON.stringify({
        "11": { status: "CROWN", note: "Porcelain veneer", updatedAt: "2025-03-11" },
        "21": { status: "CROWN", note: "Porcelain veneer", updatedAt: "2025-03-11" },
        "41": { status: "SCALING_NEEDED", note: "Needs cleaning", updatedAt: today },
      }),
    },
    {
      id: "pat_d6",
      patientCode: "DEN-P2046",
      fullName: "Siddharth Malhotra",
      phone: "+91 96114 55209",
      age: 26,
      gender: "Male",
      bloodGroup: "B+",
      allergies: "No known drug allergies",
      chronicHistory: "Lower right wisdom tooth discomfort",
      dentalChartJson: JSON.stringify({
        "48": { status: "EXTRACTION_PLANNED", note: "Impacted wisdom tooth", updatedAt: today },
        "14": { status: "RCT_DONE", note: "Root canal completed", updatedAt: "2024-09-10" },
      }),
    },
  ];

  await prisma.patient.createMany({ data: patients });

  const medicalRecords = [
    {
      id: "rec_d1",
      patientId: "pat_d1",
      doctorId: "doc_endo_1",
      visitDate: addDaysIso(today, -14),
      toothNumber: "#46",
      vitals: JSON.stringify({ bp: "126/80 mmHg", hr: "74 bpm", rbs: "132 mg/dL", painVas: "7/10" }),
      diagnosis: "Deep cavity and nerve inflammation on tooth #46",
      procedureDone: "Root canal cleaning & soothing temporary dressing",
      prescription: "1. Pain relief tablet SOS (3 days)\n2. Antibiotic course x 5 days (Penicillin-safe)\n3. Antiseptic mouthwash twice daily",
      notes: "Next visit: complete root canal filling and plan crown.",
    },
    {
      id: "rec_d2",
      patientId: "pat_d2",
      doctorId: "doc_ortho_1",
      visitDate: addDaysIso(today, -21),
      toothNumber: "Upper & Lower Arch",
      vitals: JSON.stringify({ bp: "112/72 mmHg", hr: "68 bpm", rbs: "96 mg/dL", painVas: "0/10" }),
      diagnosis: "Mild lower front tooth crowding",
      procedureDone: "3D digital mouth scan & clear aligner treatment plan",
      prescription: "1. Soft-bristle ortho toothbrush\n2. Warm salt-water rinse as needed",
      notes: "18-tray aligner plan approved. Ready for Tray #1 fitting today.",
    },
    {
      id: "rec_d3",
      patientId: "pat_d3",
      doctorId: "doc_imp_1",
      visitDate: addDaysIso(today, -30),
      toothNumber: "#26",
      vitals: JSON.stringify({ bp: "138/84 mmHg", hr: "76 bpm", rbs: "108 mg/dL", painVas: "1/10" }),
      diagnosis: "Missing upper left molar (#26) ready for implant",
      procedureDone: "3D bone scan & surgical guide preparation",
      prescription: "Continue regular blood pressure medication.",
      notes: "Scheduled for guided implant placement today.",
    },
    {
      id: "rec_d4",
      patientId: "pat_d5",
      doctorId: "doc_endo_1",
      visitDate: addDaysIso(today, -45),
      toothNumber: "#41-#44",
      vitals: JSON.stringify({ bp: "118/76 mmHg", hr: "70 bpm", rbs: "94 mg/dL", painVas: "2/10" }),
      diagnosis: "Mild gum inflammation and sensitivity",
      procedureDone: "Gentle ultrasonic cleaning & polishing",
      prescription: "Desensitizing toothpaste twice daily.",
      notes: "Review sensitivity in 6 weeks.",
    },
    {
      id: "rec_d5",
      patientId: "pat_d6",
      doctorId: "doc_imp_1",
      visitDate: addDaysIso(today, -10),
      toothNumber: "#48",
      vitals: JSON.stringify({ bp: "120/78 mmHg", hr: "72 bpm", rbs: "98 mg/dL", painVas: "6/10" }),
      diagnosis: "Impacted lower right wisdom tooth (#48)",
      procedureDone: "Panoramic X-ray & gentle soothing rinse",
      prescription: "Antibiotic & pain relief for 5 days prior to removal.",
      notes: "Scheduled for wisdom tooth removal today.",
    },
  ];

  await prisma.medicalRecord.createMany({ data: medicalRecords });

  const documents = [
    {
      id: "doc_file_1",
      patientId: "pat_d1",
      title: "Digital Tooth X-Ray (#46)",
      docType: "IOPA X-Ray",
      uploadedAt: addDaysIso(today, -14),
      fileSize: "412 KB",
      fileUrl: "/api/documents/doc_file_1",
      summary: "Clear view of #46 root canals before final filling.",
    },
    {
      id: "doc_file_2",
      patientId: "pat_d2",
      title: "3D Smile Scan & Aligner Plan",
      docType: "Intraoral Scan (STL)",
      uploadedAt: addDaysIso(today, -21),
      fileSize: "4.6 MB",
      fileUrl: "/api/documents/doc_file_2",
      summary: "18-stage clear aligner digital simulation.",
    },
    {
      id: "doc_file_3",
      patientId: "pat_d3",
      title: "3D Bone Scan (#26 Implant)",
      docType: "CBCT 3D Scan",
      uploadedAt: addDaysIso(today, -30),
      fileSize: "8.2 MB",
      fileUrl: "/api/documents/doc_file_3",
      summary: "Healthy bone width and height confirmed for #26 implant.",
    },
    {
      id: "doc_file_4",
      patientId: "pat_d6",
      title: "Full Jaw X-Ray (#48 Wisdom Tooth)",
      docType: "OPG / Panoramic",
      uploadedAt: addDaysIso(today, -10),
      fileSize: "2.4 MB",
      fileUrl: "/api/documents/doc_file_4",
      summary: "Safe clearance confirmed for wisdom tooth removal.",
    },
  ];

  await prisma.patientDocument.createMany({ data: documents });

  const appointments = [
    {
      id: "appt_d1",
      referenceCode: "DEN-4821",
      doctorId: "doc_endo_1",
      patientId: "pat_d1",
      appointmentDate: today,
      timeSlot: "09:00 AM",
      slotLockKey: `doc_endo_1__${today}__09:00 AM`,
      visitReason: "Root canal final filling (#46)",
      toothFocus: "#46",
      source: "WHATSAPP",
      status: "CONFIRMED",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d2",
      referenceCode: "DEN-4822",
      doctorId: "doc_endo_1",
      patientId: "pat_d5",
      appointmentDate: today,
      timeSlot: "10:00 AM",
      slotLockKey: `doc_endo_1__${today}__10:00 AM`,
      visitReason: "Cold sensitivity & filling check (#15)",
      toothFocus: "#15",
      source: "WEBSITE",
      status: "CHECKED_IN",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d3",
      referenceCode: "DEN-4823",
      doctorId: "doc_endo_1",
      patientId: "pat_d6",
      appointmentDate: today,
      timeSlot: "11:00 AM",
      slotLockKey: `doc_endo_1__${today}__11:00 AM`,
      visitReason: "Routine checkup & crown review (#14)",
      toothFocus: "#14",
      source: "RECEPTION",
      status: "BOOKED",
      reminder24hSent: true,
      reminder2hSent: false,
    },
    {
      id: "appt_d4",
      referenceCode: "DEN-4824",
      doctorId: "doc_ortho_1",
      patientId: "pat_d2",
      appointmentDate: today,
      timeSlot: "09:30 AM",
      slotLockKey: `doc_ortho_1__${today}__09:30 AM`,
      visitReason: "Clear aligner Tray #1 fitting",
      toothFocus: "Full Arch",
      source: "WHATSAPP",
      status: "CONFIRMED",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d5",
      referenceCode: "DEN-4825",
      doctorId: "doc_ortho_1",
      patientId: "pat_d4",
      appointmentDate: today,
      timeSlot: "11:00 AM",
      slotLockKey: `doc_ortho_1__${today}__11:00 AM`,
      visitReason: "Kids bite & space checkup",
      toothFocus: "#36, #46",
      source: "WEBSITE",
      status: "BOOKED",
      reminder24hSent: true,
      reminder2hSent: false,
    },
    {
      id: "appt_d6",
      referenceCode: "DEN-4826",
      doctorId: "doc_imp_1",
      patientId: "pat_d3",
      appointmentDate: today,
      timeSlot: "09:30 AM",
      slotLockKey: `doc_imp_1__${today}__09:30 AM`,
      visitReason: "Dental implant placement (#26)",
      toothFocus: "#26",
      source: "RECEPTION",
      status: "CHECKED_IN",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d7",
      referenceCode: "DEN-4827",
      doctorId: "doc_imp_1",
      patientId: "pat_d6",
      appointmentDate: today,
      timeSlot: "10:30 AM",
      slotLockKey: `doc_imp_1__${today}__10:30 AM`,
      visitReason: "Wisdom tooth removal (#48)",
      toothFocus: "#48",
      source: "WHATSAPP",
      status: "CONFIRMED",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d8",
      referenceCode: "DEN-4828",
      doctorId: "doc_endo_1",
      patientId: "pat_d4",
      appointmentDate: today,
      timeSlot: "12:00 PM",
      slotLockKey: `doc_endo_1__${today}__12:00 PM`,
      visitReason: "Kids protective sealant checkup",
      toothFocus: "#16, #26",
      source: "WEBSITE",
      status: "COMPLETED",
      reminder24hSent: true,
      reminder2hSent: true,
    },
    {
      id: "appt_d9",
      referenceCode: "DEN-4829",
      doctorId: "doc_endo_1",
      patientId: "pat_d3",
      appointmentDate: tomorrow,
      timeSlot: "09:30 AM",
      slotLockKey: `doc_endo_1__${tomorrow}__09:30 AM`,
      visitReason: "Crown margin check (#45)",
      toothFocus: "#45",
      source: "WHATSAPP",
      status: "BOOKED",
      reminder24hSent: false,
      reminder2hSent: false,
    },
  ];

  await prisma.appointment.createMany({ data: appointments });

  const invoices = [
    {
      id: "inv_d1",
      invoiceNumber: "DINV-2026-4101",
      patientId: "pat_d1",
      doctorId: "doc_endo_1",
      lineItemsJson: JSON.stringify([
        { description: "Root Canal Treatment (Stage 1)", tooth: "#46", qty: 1, unitPrice: 3500 },
        { description: "Digital Tooth X-Ray", tooth: "#46", qty: 1, unitPrice: 400 },
      ]),
      subtotal: 3900,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 3900,
      paidAmount: 3900,
      status: "PAID",
    },
    {
      id: "inv_d2",
      invoiceNumber: "DINV-2026-4102",
      patientId: "pat_d2",
      doctorId: "doc_ortho_1",
      lineItemsJson: JSON.stringify([
        { description: "3D Smile Scan & Aligner Plan", tooth: "Full Arch", qty: 1, unitPrice: 4500 },
      ]),
      subtotal: 4500,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 4500,
      paidAmount: 4500,
      status: "PAID",
    },
    {
      id: "inv_d3",
      invoiceNumber: "DINV-2026-4103",
      patientId: "pat_d3",
      doctorId: "doc_imp_1",
      lineItemsJson: JSON.stringify([
        { description: "3D Bone Scan & Surgical Guide", tooth: "#26", qty: 1, unitPrice: 5500 },
      ]),
      subtotal: 5500,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 5500,
      paidAmount: 3500,
      status: "PARTIAL",
    },
  ];

  await prisma.invoice.createMany({ data: invoices });

  await prisma.automationLog.createMany({
    data: [
      {
        channel: "MORNING_RUNDOWN",
        recipient: "Dr. Kavya Nair (Room 01)",
        doctorId: "doc_endo_1",
        summary: "07:30 AM Doctor Summary sent: 4 visits scheduled for today.",
        status: "DELIVERED",
      },
      {
        channel: "REMINDER_24H",
        recipient: "+91 98450 22190 (Raghavendra Hegde)",
        doctorId: "doc_endo_1",
        summary: "24h WhatsApp reminder sent for DEN-4821 (09:00 AM).",
        status: "DELIVERED",
      },
      {
        channel: "WHATSAPP_FLOW",
        recipient: "+91 98801 44712 (Nandini Subramanian)",
        doctorId: "doc_ortho_1",
        summary: "WhatsApp booking confirmed: DEN-4824 at 09:30 AM.",
        status: "DELIVERED",
      },
    ],
  });
}
