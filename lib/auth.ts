import { cookies } from "next/headers";
import type { StaffSession, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "lumina_dental_session";

const DEFAULT_SESSION: StaffSession = {
  role: "ADMIN",
  doctorId: "doc_endo_1",
  label: "Clinic Admin • Dr. Kavya Nair",
};

export async function getStaffSession(): Promise<StaffSession> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!raw) return DEFAULT_SESSION;
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<StaffSession>;
    const validRoles: UserRole[] = ["DOCTOR", "RECEPTION", "BILLING", "ADMIN"];
    const role: UserRole = validRoles.includes(parsed.role as UserRole)
      ? (parsed.role as UserRole)
      : "DOCTOR";
    return {
      role,
      doctorId: parsed.doctorId ?? "doc_endo_1",
      label: parsed.label ?? DEFAULT_SESSION.label,
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

export function resolveEffectiveDoctorId(
  session: StaffSession,
  requestedDoctorId?: string | null
): string | null {
  if (session.role === "DOCTOR") {
    return session.doctorId ?? "doc_endo_1";
  }
  return requestedDoctorId ?? session.doctorId ?? "doc_endo_1";
}
