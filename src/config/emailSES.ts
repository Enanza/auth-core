import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import logger from "../utils/logger"; // 👈 usa teu logger

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

const sesClient = new SESClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export const sendEmail = async ({ to, subject, html }: SendEmailParams) => {
  logger.debug("🚀 Iniciando envio de e-mail via AWS SES...");
  logger.debug(`📩 Destinatário: ${to}`);
  logger.debug(`📨 Remetente: ${process.env.MAIL_FROM_ADDRESS}`);

  const params = {
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Body: {
        Html: { Data: html, Charset: "UTF-8" },
      },
      Subject: { Data: subject, Charset: "UTF-8" },
    },
    Source: process.env.MAIL_FROM_ADDRESS!,
  };

  try {
    const result = await sesClient.send(new SendEmailCommand(params));
    logger.info(`[AWS SES] E-mail enviado com sucesso para ${to} (${result.MessageId})`);
    return result;
  } catch (error: any) {
    logger.error(`[AWS SES] Falha ao enviar e-mail para ${to}: ${error.message}`);
    if (error.$metadata) {
      logger.debug(`[AWS SES] Metadata: ${JSON.stringify(error.$metadata)}`);
    }
    throw error;
  }
};