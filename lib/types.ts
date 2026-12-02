export type BookingSource = "WEBSITE" | "WHATSAPP" | "RECEPTION";

export type AppointmentStatus =
  | "BOOKED"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type InvoiceStatus = "PAID" | "PARTIAL" | "PENDING";

export type UserRole = "DOCTOR" | "RECEPTION" | "BILLING" | "ADMIN";

export interface StaffSession {
  role: UserRole;
  doctorId: string | null;
  label: string;
}

export function canSwitchDoctor(role: UserRole): boolean {
  return role === "RECEPTION" || role === "ADMIN" || role === "BILLING";
}

export type ToothCondition =
  | "HEALTHY"
  | "CARIES"
  | "RCT_DONE"
  | "CROWN"
  | "IMPLANT"
  | "EXTRACTION_PLANNED"
  | "MISSING"
  | "SCALING_NEEDED";

export interface ToothChartEntry {
  status: ToothCondition;
  note?: string;
  updatedAt?: string;
}

export type DentalChartMap = Record<string, ToothChartEntry>;

export const FDI_UPPER_RIGHT = ["18", "17", "16", "15", "14", "13", "12", "11"] as const;
export const FDI_UPPER_LEFT = ["21", "22", "23", "24", "25", "26", "27", "28"] as const;
export const FDI_LOWER_RIGHT = ["48", "47", "46", "45", "44", "43", "42", "41"] as const;
export const FDI_LOWER_LEFT = ["31", "32", "33", "34", "35", "36", "37", "38"] as const;

export const TOOTH_CONDITION_META: Record<
  ToothCondition,
  { label: string; short: string; badgeClass: string }
> = {
  HEALTHY: {
    label: "Healthy / Sound",
    short: "OK",
    badgeClass:
      "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
  },
  CARIES: {
    label: "Dental Caries / Cavity",
    short: "CAR",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200",
  },
  RCT_DONE: {
    label: "Root Canal Treated",
    short: "RCT",
    badgeClass:
      "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200",
  },
  CROWN: {
    label: "Crown / Veneer",
    short: "CRN",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200",
  },
  IMPLANT: {
    label: "Dental Implant",
    short: "IMP",
    badgeClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/70 dark:text-teal-200",
  },
  EXTRACTION_PLANNED: {
    label: "Impacted / Extract",
    short: "EXT",
    badgeClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/70 dark:text-orange-200",
  },
  SCALING_NEEDED: {
    label: "Periodontal / Calculus",
    short: "PER",
    badgeClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-200",
  },
  MISSING: {
    label: "Missing Tooth",
    short: "MIS",
    badgeClass:
      "border-slate-300 bg-slate-100 text-slate-400 line-through dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-500",
  },
};

export interface PatientDoc {
  id: string;
  title: string;
  docType: string;
  uploadedAt: string;
  fileSize: string;
  fileUrl: string;
  summary?: string | null;
}

export interface VisitVitals {
  bp?: string;
  hr?: string;
  rbs?: string;
  painVas?: string;
}

export interface VisitHistoryItem {
  id: string;
  date: string;
  doctorId: string;
  doctorName: string;
  department: string;
  toothNumber?: string | null;
  diagnosis: string;
  procedureDone?: string | null;
  prescription: string;
  notes?: string | null;
  vitals?: VisitVitals | null;
}

export interface PatientProfile {
  id: string;
  patientCode: string;
  fullName: string;
  phone: string;
  age?: number | null;
  gender?: string | null;
  bloodGroup?: string | null;
  allergies?: string | null;
  chronicHistory?: string | null;
  dentalChart: DentalChartMap;
  history: VisitHistoryItem[];
  documents: PatientDoc[];
}

export interface MorningAppointment {
  id: string;
  referenceCode: string;
  doctorId: string;
  doctorName: string;
  department: string;
  consultFee: number;
  chamberNo?: string | null;
  appointmentDate: string;
  timeSlot: string;
  visitReason: string;
  toothFocus?: string | null;
  source: BookingSource;
  status: AppointmentStatus;
  reminder24hSent: boolean;
  reminder2hSent: boolean;
  patient: PatientProfile;
}

export interface DoctorSummary {
  id: string;
  name: string;
  department: string;
  qualification: string;
  chamberNo?: string | null;
  consultFee: number;
  opdTimings: string;
  experienceYears: number;
  bio?: string | null;
  isActive: boolean;
}

export interface InvoiceLineItem {
  description: string;
  tooth?: string;
  qty: number;
  unitPrice: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  patientCode: string;
  doctorId: string;
  doctorName: string;
  department: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  issuedAt: string;
}

export const DENTAL_SPECIALTIES = [
  "Root Canal & General Care",
  "Braces & Aligners",
  "Implants & Oral Surgery",
] as const;

export type DentalSpecialty = (typeof DENTAL_SPECIALTIES)[number];

export interface DashboardOverviewStats {
  totalAppointments: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  monthlySeries: { month: string; appointments: number }[];
  statusSeries: { name: string; value: number; color: string }[];
  recentLogs: {
    id: string;
    channel: string;
    recipient: string;
    summary: string;
    status: string;
    createdAt: string;
  }[];
}

export interface DentalServiceItem {
  id: string;
  name: string;
  specialty: DentalSpecialty;
  duration: string;
  priceInr: number;
  description: string;
}

