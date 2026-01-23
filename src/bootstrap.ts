// src/bootstrap.ts
import prisma from "./config/db";
import { bootstrapRabbit } from "./events/rabbitmq";

export async function bootstrap() {
  console.log("🔌 Connecting to database...");

  await prisma.$connect();

  console.log("✅ Database connected");

  await bootstrapRabbit(); // ⬅️ AQUI
}