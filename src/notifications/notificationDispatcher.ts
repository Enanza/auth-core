import { EmailDispatcher } from "./emails/emailDispatcher";
import { SmsDispatcher } from "./sms/smsDispatcher";
import logger from "../utils/logger";

/**
 * 📬 Centralizador: apenas decide qual canal será usado
 */
export class NotificationDispatcher {
  static async sendNotification(notificationPayload: any) {
    try {
      const { identifier, typeName } = notificationPayload;
      const normalizedTypeName = typeName?.toLowerCase?.() || "email";

      switch (normalizedTypeName) {
        case "sms":
        case "phone":
          await SmsDispatcher.sendSMS(notificationPayload);
          logger.info(`[NotificationDispatcher] SMS enviado para ${identifier}`);
          break;

        case "email":
        default:
          await EmailDispatcher.sendEmail(notificationPayload);
          logger.info(`[NotificationDispatcher] Email enviado para ${identifier}`);
          break;
      }
    } catch (error: any) {
      logger.error(`[NotificationDispatcher] Erro ao enviar notificação: ${error.message}`);
    }
  }
}