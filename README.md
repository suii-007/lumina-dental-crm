# Lumina Dental & Implant Centre — Booking & Clinical CRM

Multi-doctor dental clinic booking portal, staff admin dashboard, interactive 32-tooth FDI odontogram, WhatsApp Flow v6.0 simulator, digital dental invoicing, and CSV reporting built with Next.js 16 (App Router), TypeScript, Tailwind CSS, Recharts, and Prisma.

## Features

- **Public Dental Booking Portal (`/`)**:
  - 3 core dental specialists across Root Canal & General Care, Braces & Aligners, and Implants & Oral Surgery.
  - Real-time operatory slot availability with atomic composite locking (`slotLockKey`).
  - Self-service booking lookup, rescheduling, and cancellation by `DEN-XXXX` reference or mobile number.
  - Meta WhatsApp Cloud API (v26.0) + Flow v6.0 simulator & webhook (`/api/whatsapp/webhook`).
- **Clinic Staff & Dentist Dashboard (`/dashboard`)**:
  - Overview KPI cards, monthly `Appointments Overview` bar chart, and live `Appointment Status` donut chart.
  - Role-based workspace view switcher (`Admin`, `Front Desk`, `Doctor` isolated view, `Billing`).
  - Morning Chair Rundown with click-to-open **Visual 32-Tooth FDI Odontogram**, allergy/medical alerts, clinical visit notes, and dental imaging vault (`IOPA`, `OPG`, `CBCT`, `STL`).
  - Itemized dental invoicing (`DINV-YYYY-XXXX`), print/PDF view, and date-range CSV export (`/api/reports?format=csv`).

## Getting Started

1. Copy `.env.example` to `.env` and set your database URL (local SQLite is configured in `prisma/schema.prisma`; PostgreSQL production schema is in `prisma/schema.postgres.prisma`).
2. Install dependencies and push the Prisma schema:

```bash
npm install
npx prisma generate
npx prisma db push
```

3. Run in development or production:

```bash
npm run dev
# or
npm run build
npm run start -- -p 3100
```
