import { prisma } from "./prisma";
import { ensureSeededDatabase } from "./seed-data";
import { DENTAL_TIME_SLOTS, sortByTimeSlot } from "./slots";
import type {
  AppointmentStatus,
  BookingSource,
  DashboardOverviewStats,
  DentalChartMap,
  DentalServiceItem,
  DoctorSummary,
  InvoiceLineItem,
  InvoiceRecord,
  InvoiceStatus,
  MorningAppointment,
  PatientProfile,
  VisitVitals,
} from "./types";

export async function getActiveDentists(department?: string): Promise<DoctorSummary[]> {
  await ensureSeededDatabase();
  return prisma.doctor.findMany({
    where: {
      isActive: true,
      ...(department && department !== "ALL" ? { department } : {}),
    },
    orderBy: [{ department: "asc" }, { name: "asc" }],
  });
}

export async function getAvailableSlotsForDentist(
  doctorId: string,
  appointmentDate: string
): Promise<{ timeSlot: string; available: boolean }[]> {
  await ensureSeededDatabase();
  const booked = await prisma.appointment.findMany({
    where: {
      doctorId,
      appointmentDate,
      status: { not: "CANCELLED" },
    },
    select: { timeSlot: true },
  });
  const bookedSet = new Set(booked.map((b) => b.timeSlot));
  return DENTAL_TIME_SLOTS.map((slot) => ({
    timeSlot: slot,
    available: !bookedSet.has(slot),
  }));
}

function parseDentalChart(raw: string | null): DentalChartMap {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as DentalChartMap;
  } catch {
    return {};
  }
}

export async function getDentistMorningAppointments(params: {
  doctorId: string;
  appointmentDate: string;
}): Promise<MorningAppointment[]> {
  await ensureSeededDatabase();

  const rows = await prisma.appointment.findMany({
    where: {
      doctorId: params.doctorId,
      appointmentDate: params.appointmentDate,
    },
    include: {
      doctor: true,
      patient: {
        include: {
          medicalRecords: {
            include: { doctor: true },
            orderBy: { visitDate: "desc" },
          },
          documents: {
            orderBy: { uploadedAt: "desc" },
          },
        },
      },
    },
  });

  const mapped: MorningAppointment[] = rows.map((row) => ({
    id: row.id,
    referenceCode: row.referenceCode,
    doctorId: row.doctorId,
    doctorName: row.doctor.name,
    department: row.doctor.department,
    consultFee: row.doctor.consultFee,
    chamberNo: row.doctor.chamberNo,
    appointmentDate: row.appointmentDate,
    timeSlot: row.timeSlot,
    visitReason: row.visitReason,
    toothFocus: row.toothFocus,
    source: row.source as BookingSource,
    status: row.status as AppointmentStatus,
    reminder24hSent: row.reminder24hSent,
    reminder2hSent: row.reminder2hSent,
    patient: {
      id: row.patient.id,
      patientCode: row.patient.patientCode,
      fullName: row.patient.fullName,
      phone: row.patient.phone,
      age: row.patient.age,
      gender: row.patient.gender,
      bloodGroup: row.patient.bloodGroup,
      allergies: row.patient.allergies,
      chronicHistory: row.patient.chronicHistory,
      dentalChart: parseDentalChart(row.patient.dentalChartJson),
      history: row.patient.medicalRecords.map((rec) => {
        let parsedVitals: VisitVitals | null = null;
        if (rec.vitals) {
          try {
            parsedVitals = JSON.parse(rec.vitals) as VisitVitals;
          } catch {
            parsedVitals = null;
          }
        }
        return {
          id: rec.id,
          date: rec.visitDate,
          doctorId: rec.doctorId,
          doctorName: rec.doctor.name,
          department: rec.doctor.department,
          toothNumber: rec.toothNumber,
          diagnosis: rec.diagnosis,
          procedureDone: rec.procedureDone,
          prescription: rec.prescription,
          notes: rec.notes,
          vitals: parsedVitals,
        };
      }),
      documents: row.patient.documents.map((doc) => ({
        id: doc.id,
        title: doc.title,
        docType: doc.docType,
        uploadedAt: doc.uploadedAt,
        fileSize: doc.fileSize,
        fileUrl: doc.fileUrl,
        summary: doc.summary,
      })),
    },
  }));

  return sortByTimeSlot(mapped);
}

export async function getInvoicesForDentist(doctorId?: string): Promise<InvoiceRecord[]> {
  await ensureSeededDatabase();
  const rows = await prisma.invoice.findMany({
    where: doctorId ? { doctorId } : undefined,
    include: {
      patient: true,
      doctor: true,
    },
    orderBy: { issuedAt: "desc" },
  });

  return rows.map((inv) => {
    let lineItems: InvoiceLineItem[] = [];
    try {
      lineItems = JSON.parse(inv.lineItemsJson) as InvoiceLineItem[];
    } catch {
      lineItems = [];
    }
    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patientId: inv.patientId,
      patientName: inv.patient.fullName,
      patientCode: inv.patient.patientCode,
      doctorId: inv.doctorId,
      doctorName: inv.doctor.name,
      department: inv.doctor.department,
      lineItems,
      subtotal: inv.subtotal,
      taxRate: inv.taxRate,
      taxAmount: inv.taxAmount,
      totalAmount: inv.totalAmount,
      paidAmount: inv.paidAmount,
      status: inv.status as InvoiceStatus,
      issuedAt: inv.issuedAt.toISOString(),
    };
  });
}

export function makeSlotLockKey(
  doctorId: string,
  appointmentDate: string,
  timeSlot: string
): string {
  return `${doctorId}__${appointmentDate}__${timeSlot}`;
}

export async function getDashboardOverview(
  doctorId?: string
): Promise<DashboardOverviewStats> {
  await ensureSeededDatabase();

  const [appointments, logs] = await Promise.all([
    prisma.appointment.findMany({
      where: doctorId ? { doctorId } : undefined,
      select: { status: true, appointmentDate: true },
    }),
    prisma.automationLog.findMany({
      where: doctorId ? { doctorId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  let pendingCount = 0;
  let confirmedCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;

  for (const a of appointments) {
    if (a.status === "BOOKED" || a.status === "CHECKED_IN" || a.status === "IN_CONSULTATION") {
      pendingCount++;
    } else if (a.status === "CONFIRMED") {
      confirmedCount++;
    } else if (a.status === "COMPLETED") {
      completedCount++;
    } else if (a.status === "CANCELLED" || a.status === "NO_SHOW") {
      cancelledCount++;
    }
  }

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  // Baseline clinic history per month + live DB appointments in their respective month
  const basePattern = doctorId
    ? [18, 24, 29, 34, 41, 30, 35, 42, 48, 28, 32, 38]
    : [105, 165, 208, 242, 302, 212, 248, 304, 356, 204, 226, 310];

  const liveCounts = new Array<number>(12).fill(0);
  for (const a of appointments) {
    const monthPart = Number(a.appointmentDate.split("-")[1]);
    if (monthPart >= 1 && monthPart <= 12) {
      liveCounts[monthPart - 1] += 1;
    }
  }

  const monthlySeries = months.map((month, idx) => ({
    month,
    appointments: basePattern[idx] + liveCounts[idx],
  }));

  const statusSeries = [
    { name: "Pending", value: Math.max(pendingCount, 0), color: "#F59E0B" },
    { name: "Confirmed", value: Math.max(confirmedCount, 0), color: "#2563EB" },
    { name: "Completed", value: Math.max(completedCount, 0), color: "#0D9488" },
    { name: "Cancelled", value: Math.max(cancelledCount, 0), color: "#E11D48" },
  ];

  return {
    totalAppointments: appointments.length,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledCount,
    monthlySeries,
    statusSeries,
    recentLogs: logs.map((l) => ({
      id: l.id,
      channel: l.channel,
      recipient: l.recipient,
      summary: l.summary,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}

export async function getAllPatientsDirectory(): Promise<PatientProfile[]> {
  await ensureSeededDatabase();
  const rows = await prisma.patient.findMany({
    include: {
      medicalRecords: {
        include: { doctor: true },
        orderBy: { visitDate: "desc" },
      },
      documents: {
        orderBy: { uploadedAt: "desc" },
      },
    },
    orderBy: { fullName: "asc" },
  });

  return rows.map((p) => ({
    id: p.id,
    patientCode: p.patientCode,
    fullName: p.fullName,
    phone: p.phone,
    age: p.age,
    gender: p.gender,
    bloodGroup: p.bloodGroup,
    allergies: p.allergies,
    chronicHistory: p.chronicHistory,
    dentalChart: parseDentalChart(p.dentalChartJson),
    history: p.medicalRecords.map((rec) => {
      let parsedVitals: VisitVitals | null = null;
      if (rec.vitals) {
        try {
          parsedVitals = JSON.parse(rec.vitals) as VisitVitals;
        } catch {
          parsedVitals = null;
        }
      }
      return {
        id: rec.id,
        date: rec.visitDate,
        doctorId: rec.doctorId,
        doctorName: rec.doctor.name,
        department: rec.doctor.department,
        toothNumber: rec.toothNumber,
        diagnosis: rec.diagnosis,
        procedureDone: rec.procedureDone,
        prescription: rec.prescription,
        notes: rec.notes,
        vitals: parsedVitals,
      };
    }),
    documents: p.documents.map((doc) => ({
      id: doc.id,
      title: doc.title,
      docType: doc.docType,
      uploadedAt: doc.uploadedAt,
      fileSize: doc.fileSize,
      fileUrl: doc.fileUrl,
      summary: doc.summary,
    })),
  }));
}

export const DENTAL_SERVICES_CATALOG: DentalServiceItem[] = [
  {
    id: "srv_rct",
    name: "Gentle Root Canal Treatment",
    specialty: "Root Canal & General Care",
    duration: "45 mins",
    priceInr: 6500,
    description: "Painless root canal cleaning & sealing to save your natural tooth.",
  },
  {
    id: "srv_checkup",
    name: "Dental Checkup & Cleaning",
    specialty: "Root Canal & General Care",
    duration: "30 mins",
    priceInr: 1800,
    description: "Complete oral exam, digital X-ray if needed, and gentle polishing.",
  },
  {
    id: "srv_aligners",
    name: "Clear Aligners & Braces",
    specialty: "Braces & Aligners",
    duration: "30 mins scan",
    priceInr: 4500,
    description: "3D digital mouth scan and custom clear aligners for straight teeth.",
  },
  {
    id: "srv_kids",
    name: "Kids Dental Care & Sealants",
    specialty: "Braces & Aligners",
    duration: "25 mins",
    priceInr: 1600,
    description: "Friendly checkups, cavity protection, and early bite guidance.",
  },
  {
    id: "srv_implant",
    name: "Dental Implants & Crowns",
    specialty: "Implants & Oral Surgery",
    duration: "60 mins",
    priceInr: 28000,
    description: "Natural-looking tooth replacement and custom-matched crowns.",
  },
  {
    id: "srv_wisdom",
    name: "Wisdom Tooth Removal",
    specialty: "Implants & Oral Surgery",
    duration: "45 mins",
    priceInr: 5500,
    description: "Comfortable, gentle wisdom tooth care with quick recovery.",
  },
];

