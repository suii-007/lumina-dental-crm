import { DentistWorkspaceClient } from "@/components/dental/DentistWorkspaceClient";
import { getStaffSession, resolveEffectiveDoctorId } from "@/lib/auth";
import {
  DENTAL_SERVICES_CATALOG,
  getActiveDentists,
  getAllPatientsDirectory,
  getDashboardOverview,
  getDentistMorningAppointments,
  getInvoicesForDentist,
} from "@/lib/dental-queries";
import { getTodayIsoDate } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; doctorId?: string }>;
}) {
  const params = await searchParams;
  const [doctors, session] = await Promise.all([
    getActiveDentists(),
    getStaffSession(),
  ]);

  const effectiveDoctorId =
    resolveEffectiveDoctorId(session, params.doctorId) ??
    doctors[0]?.id ??
    "doc_endo_1";

  const today = getTodayIsoDate();
  const scopeDoctorId =
    session.role === "DOCTOR" ? effectiveDoctorId : undefined;

  const [appointments, invoices, overview, patients] = await Promise.all([
    getDentistMorningAppointments({
      doctorId: effectiveDoctorId,
      appointmentDate: today,
    }),
    getInvoicesForDentist(effectiveDoctorId),
    getDashboardOverview(scopeDoctorId),
    getAllPatientsDirectory(),
  ]);

  return (
    <DentistWorkspaceClient
      doctors={doctors}
      services={DENTAL_SERVICES_CATALOG}
      initialSession={{ ...session, doctorId: effectiveDoctorId }}
      initialAppointments={appointments}
      initialInvoices={invoices}
      initialOverview={overview}
      initialPatients={patients}
      initialTab={params.tab}
    />
  );
}
