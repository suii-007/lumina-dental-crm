import { ensureSeededDatabase } from "../lib/seed-data";
import { prisma } from "../lib/prisma";

async function main() {
  await ensureSeededDatabase();
  const doctors = await prisma.doctor.count();
  const appointments = await prisma.appointment.count();
  console.log(`Seeded dental database cleanly: ${doctors} specialists, ${appointments} appointments.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
