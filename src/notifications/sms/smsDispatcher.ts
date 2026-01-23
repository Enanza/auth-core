import logger from "../../utils/logger";
import { SmsVerificationTemplates } from "./smsTemplateMapper";
import { SmsType } from "./smsTypes";
import { mimoSmsClient } from "./providers/MimoSmsClient";

// AWS SNS desativado (mantido apenas como referência futura)
// import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
// const sns = new SNSClient({
//   region: "eu-west-1",
//   endpoint: "https://sns.eu-west-1.amazonaws.com",
//   maxAttempts: 3,
// });

export class SmsDispatcher {
  /**
   * 📱 Envia uma verificação por SMS
   */
  static async sendSMS(smsPayload: any) {
    try {
      const { identifier, operation, code, userName } = smsPayload;

      // 🔍 Mapeia a operação para um tipo de SMS
      const smsType =
        (Object.values(SmsType).find(
          (type) => type.toLowerCase() === operation.toLowerCase()
        ) as SmsType) || SmsType.ACCOUNT_VERIFICATION;

      // 🔹 Busca o template correspondente
      const template = SmsVerificationTemplates[smsType];
      if (!template) {
        logger.warn(
          `[SmsDispatcher] Template SMS não encontrado para ${operation}`
        );
        return;
      }

      // 🧩 Monta a mensagem (já GSM-safe)
      const message =
        typeof template.body === "function"
          ? template.body({ userName, code })
          : template.body;

      // 🚀 Envia via MIMO
      await mimoSmsClient.sendSms(identifier, message);

      logger.info(
        `[SmsDispatcher] SMS enviado com sucesso para ${identifier}`
      );
    } catch (error: any) {
      logger.error(
        `[SmsDispatcher] Falha ao enviar SMS: ${error.message}`
      );
      throw error; // importante: propaga erro
    }
  }
}