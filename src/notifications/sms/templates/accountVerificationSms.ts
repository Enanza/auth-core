import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Verificação de conta (antes da criação)
 * Enviado quando o usuário informa o número de telefone
 * para confirmar que é válido e realmente pertence a ele.
 */
export const accountVerificationSms: SmsTemplate = {
  subject: "Verificação de conta",
  body: (data) =>
    `Olá ${data.userName || ""} 👋, o teu código de verificação é: ${data.code}.` +
    `\nUsa este código para confirmar o teu número de telefone e continuar com a criação da conta.` +
    `\nO código expira em ${data.expiration || "10"} minutos.`,
};