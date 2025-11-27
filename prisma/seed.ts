// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import { verificationTypeSeeder } from "./seeds/verificationTypeSeeder";
import { countrySeeder } from "./seeds/countrySeeder";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");
  await verificationTypeSeeder();
  await countrySeeder();
  console.log("✅ Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
});