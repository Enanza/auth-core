// rabbitmq.ts
import amqp from "amqplib";
import logger from "../utils/logger";

let connection: any = null;
let channel: any = null;

// ----------------------------------------------------------
//  Get or create channel
// ----------------------------------------------------------
export async function getChannel() {
  try {
    if (!connection) {
      logger.info("📡 Conectando ao RabbitMQ...");

      connection = await amqp.connect("amqp://guest:guest@localhost:5672");

      logger.info("✅ Conectado ao RabbitMQ");
    }

    if (!channel) {
      channel = await connection.createChannel();
      logger.info("📦 Canal AMQP criado");
    }

    return channel;
  } catch (err) {
    logger.error("❌ Erro ao conectar ao RabbitMQ:", err);
    throw err;
  }
}

// ----------------------------------------------------------
//  Publish any event with logging
// ----------------------------------------------------------
export async function publishEvent(
  exchange: string,
  routingKey: string,
  payload: any
) {
  try {
    const ch = await getChannel();

    await ch.assertExchange(exchange, "topic", { durable: true });

    const buffer = Buffer.from(JSON.stringify(payload));

    const ok = ch.publish(exchange, routingKey, buffer, { persistent: true });

    if (ok) {
      logger.info(
        `📤 Evento enviado → exchange: "${exchange}", routingKey: "${routingKey}"`
      );
      logger.info(`📦 Payload: ${JSON.stringify(payload)}`);
    } else {
      logger.warn("⚠️ RabbitMQ rejeitou a publicação do evento!");
    }
  } catch (err) {
    logger.error(`❌ Erro ao publicar evento "${routingKey}"`, err);
    throw err;
  }
}