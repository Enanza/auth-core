import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import logger from "../../utils/logger";
import { SmsVerificationTemplates } from "./smsTemplateMapper";
import { SmsType } from "./smsTypes";
import { twilioClient } from "../../config/twilio";

/* //const sns = new SNSClient({ region: process.env.AWS_REGION });
const sns = new SNSClient({
  region: "eu-west-1",
  endpoint: "https://sns.eu-west-1.amazonaws.com",
  maxAttempts: 3,
});
 */

export class SmsDispatcher {
  /**
   * 📱 Envia uma verificação por SMS
   */
  static async sendSMS(smsPayload: any) {
    try {
      const { identifier, operation, code, userName } = smsPayload;

      // 🔍 Tenta mapear a operação para um tipo de SMS conhecido
      const smsType =
        (Object.values(SmsType).find(
          (type) => type.toLowerCase() === operation.toLowerCase()
        ) as SmsType) || SmsType.ACCOUNT_VERIFICATION;

      // 🔹 Busca o template correspondente
      const template = SmsVerificationTemplates[smsType];
      if (!template) {
        logger.warn(`[SmsDispatcher] Template SMS não encontrado para ${operation}`);
        return;
      }

      // 🧩 Monta a mensagem
      const message =
        typeof template.body === "function"
          ? template.body({ userName, code })
          : template.body;

      // 🚀 ENVIO VIA TWILIO
      const response = await twilioClient.messages.create({
        body: message || `Código de verificação: ${code}`,
        from: process.env.TWILIO_PHONE_NUMBER!,
        to: identifier,
      });

      logger.info(
        `[SmsDispatcher] SMS Twilio enviado para ${identifier} (SID: ${response.sid})`
      );

      /* // 🚀 Envia via AWS SNS
      await sns.send(
        new PublishCommand({
          Message: message || `Código de verificação: ${code}`,
          PhoneNumber: identifier,
        })
      ); 
      
      logger.info(`[SmsDispatcher] SMS enviado com sucesso para ${identifier}`); */

    } catch (error: any) {
      logger.error(`[SmsDispatcher] Falha ao enviar SMS: ${error.message}`);
    }
  }
}