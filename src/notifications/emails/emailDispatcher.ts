import { sendEmail } from "../../config/emailSES";
import logger from "../../utils/logger";
import { emailTemplateMapper } from "./emailTemplateMapper";

/**
 * 📧 Responsável por resolver e enviar e-mails de verificação
 */
export class EmailDispatcher {
  private static async dispatch(to: string, subject: string, html: string) {
    try {
      const result = await sendEmail({ to, subject, html });
      logger.info(`[EmailDispatcher] E-mail enviado para ${to} (${result?.MessageId || "n/a"})`);
    } catch (error: any) {
      logger.error(`[EmailDispatcher] Falha ao enviar e-mail para ${to}: ${error.message}`);
    }
  }

  static async sendEmail(emailPayload: any) {
    try {
      const { identifier, operation} = emailPayload;

      // 🔹 Obtém diretamente o template da operação
      const templateFn = emailTemplateMapper(operation);
      if (!templateFn) {
        logger.warn(`[EmailDispatcher] Nenhum template configurado para operação: ${operation}`);
        return;
      }

      // 🔧 Gera o conteúdo
      const { subject, html } = await templateFn(emailPayload);

      // 📨 Envia o e-mail
      await this.dispatch(identifier, subject, html);
      logger.info(`[EmailDispatcher] Verificação enviada com sucesso para ${identifier}`);
      
    } catch (error: any) {
      logger.error(`[EmailDispatcher] Erro ao enviar verificação: ${error.message}`);
    }
  }
}