import dotenv from "dotenv";
dotenv.config();

import logger from "../utils/logger";
import amqp from "amqplib";

// importando o dispatcher central
import { NotificationDispatcher } from "../notifications/notificationDispatcher";

type RabbitMessage = {
  content: Buffer;
  fields: {
    routingKey: string;
    consumerTag: string;
    deliveryTag: number;
    redelivered: boolean;
    exchange: string;
  };
  properties: any;
};

async function startWorker() {
  try {
    logger.info("🚀 Iniciando Notification Worker...");

    const connection = await amqp.connect(
      process.env.RABBIT_URL || "amqp://guest:guest@localhost:5672"
    );

    const channel = await connection.createChannel();

    await channel.assertExchange("notifications", "topic", { durable: true });
    await channel.assertQueue("notifications_queue", { durable: true });

    await channel.bindQueue("notifications_queue", "notifications", "send.*");

    // Aceitar TODOS eventos (ou manter "send.sms" e "send.email")

    logger.info("📡 Worker conectado. Aguardando mensagens...");

    channel.consume("notifications_queue", async (msg: RabbitMessage | null) => {
      if (!msg) return;

      const data = JSON.parse(msg.content.toString());
      const routingKey = msg.fields.routingKey;

      logger.info(`📥 Mensagem recebida → ${routingKey}`);
      logger.info(`📦 Payload: ${JSON.stringify(data)}`);

      try {
        await NotificationDispatcher.sendNotification(data);

        channel.ack(msg);
        logger.info("✔ Mensagem processada");
      } catch (error) {
        logger.error("❌ Erro ao processar mensagem:", error);
        setTimeout(() => channel.nack(msg, false, true), 3000);
      }
    });
  } catch (error) {
    logger.error("❌ Erro ao iniciar worker:", error);
  }
}

startWorker();