import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Verificação de conta (antes da criação)
 * Enviado quando o usuário informa o número de telefone
 * para confirmar que é válido e realmente pertence a ele.
 */
export const accountVerificationSms: SmsTemplate = {
  subject: "Verificacao de conta",
  body: (data) =>
    `Ola ${data.userName || ""}, o teu codigo de verificacao e: ${data.code}.` +
    `\nUsa este codigo para confirmar o teu numero de telemovel.`
};