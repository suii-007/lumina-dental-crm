// Meta WhatsApp Cloud API (v26.0) + Flow JSON v6.0 for Multi-Specialty Dental Clinic
// Routes SELECT_DENTIST_DATE -> SELECT_CHAIR_SLOT_CONFIRM with live operatory slot locking.

export const WHATSAPP_DENTAL_NUMBER = "918041289400";

export function buildPrefilledDentalWhatsAppUrl(params?: {
  department?: string;
  doctorName?: string;
  date?: string;
}): string {
  const baseMessage = params?.doctorName
    ? `Hi Lumina Dental, I would like to book a dental appointment with ${params.doctorName} (${params.department ?? "Dental OPD"})${params.date ? ` on ${params.date}` : ""}.`
    : "Hi Lumina Dental, I am a patient looking for a dental appointment.";
  return `https://wa.me/${WHATSAPP_DENTAL_NUMBER}?text=${encodeURIComponent(baseMessage)}`;
}

export const DENTAL_WHATSAPP_FLOW_JSON = {
  version: "6.0",
  data_api_version: "3.0",
  routing_model: {
    SELECT_DENTIST_DATE: ["SELECT_CHAIR_SLOT_CONFIRM"],
    SELECT_CHAIR_SLOT_CONFIRM: [],
  },
  screens: [
    {
      id: "SELECT_DENTIST_DATE",
      title: "Lumina Dental Appointment",
      data: {
        specialties: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
            },
          },
          __example__: [
            { id: "Root Canal & General Care", title: "Root Canal & General Care" },
            { id: "Braces & Aligners", title: "Braces & Aligners" },
            { id: "Implants & Oral Surgery", title: "Implants & Oral Surgery" },
          ],
        },
        dentists: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
            },
          },
          __example__: [
            { id: "doc_endo_1", title: "Dr. Kavya Nair (Root Canal & General Care)" },
            { id: "doc_ortho_1", title: "Dr. Rohan Deshmukh (Braces & Aligners)" },
            { id: "doc_imp_1", title: "Dr. Vikramaditya Rao (Implants & Oral Surgery)" },
          ],
        },
      },
      layout: {
        type: "SingleColumnLayout",
        children: [
          {
            type: "Form",
            name: "dentist_date_form",
            children: [
              {
                type: "Dropdown",
                name: "department",
                label: "Select Dental Specialty",
                required: true,
                "data-source": "${data.specialties}",
              },
              {
                type: "Dropdown",
                name: "doctor_id",
                label: "Select Dentist",
                required: true,
                "data-source": "${data.dentists}",
              },
              {
                type: "DatePicker",
                name: "appointment_date",
                label: "Preferred Visit Date",
                required: true,
              },
              {
                type: "Footer",
                label: "Check Live Chair Slots",
                "on-click-action": {
                  name: "data_exchange",
                  payload: {
                    action: "FETCH_SLOTS",
                    department: "${form.department}",
                    doctor_id: "${form.doctor_id}",
                    appointment_date: "${form.appointment_date}",
                  },
                },
              },
            ],
          },
        ],
      },
    },
    {
      id: "SELECT_CHAIR_SLOT_CONFIRM",
      title: "Choose Operatory Slot & Concern",
      terminal: true,
      data: {
        doctor_label: {
          type: "string",
          __example__: "Dr. Kavya Nair (Endodontics)",
        },
        appointment_date: {
          type: "string",
          __example__: "2026-12-01",
        },
        available_slots: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
            },
          },
          __example__: [
            { id: "09:30 AM", title: "09:30 AM (Operatory Open)" },
            { id: "10:30 AM", title: "10:30 AM (Operatory Open)" },
          ],
        },
      },
      layout: {
        type: "SingleColumnLayout",
        children: [
          {
            type: "Form",
            name: "slot_confirm_form",
            children: [
              {
                type: "TextSubheading",
                text: "${data.doctor_label} - ${data.appointment_date}",
              },
              {
                type: "RadioButtonsGroup",
                name: "time_slot",
                label: "Live Available Operatory Slots",
                required: true,
                "data-source": "${data.available_slots}",
              },
              {
                type: "TextInput",
                name: "patient_name",
                label: "Patient Full Name",
                required: true,
              },
              {
                type: "TextInput",
                name: "patient_phone",
                label: "WhatsApp Mobile Number",
                required: true,
              },
              {
                type: "TextInput",
                name: "visit_reason",
                label: "Dental Concern (e.g., Toothache, Scaling, Aligner)",
                required: false,
              },
              {
                type: "Footer",
                label: "Confirm Dental Booking",
                "on-click-action": {
                  name: "complete",
                  payload: {
                    action: "CONFIRM_BOOKING",
                    time_slot: "${form.time_slot}",
                    patient_name: "${form.patient_name}",
                    patient_phone: "${form.patient_phone}",
                    visit_reason: "${form.visit_reason}",
                  },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as const;
