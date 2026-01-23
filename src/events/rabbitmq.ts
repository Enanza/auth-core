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

      const url = process.env.RABBITMQ_URL;
      if (!url) {
        throw new Error("RABBITMQ_URL not defined");
      }

      connection = await amqp.connect(url);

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

// ----------------------------------------------------------
//  Bootstrap RabbitMQ (fail-fast)
// ----------------------------------------------------------
export async function bootstrapRabbit() {
  logger.info("🐇 Verificando conexão com RabbitMQ...");

  const ch = await getChannel();

  // sanity check: operação simples
  await ch.checkExchange("amq.topic").catch(() => {});

  logger.info("✅ RabbitMQ pronto");
}
