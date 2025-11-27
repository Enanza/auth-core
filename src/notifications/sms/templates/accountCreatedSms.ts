import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Conta criada com sucesso
 * Enviado após o registro do usuário.
 */
export const accountCreatedSms: SmsTemplate = {
  subject: "Conta criada com sucesso",
  body: (data) =>
    `Olá ${data.userName}, a tua conta foi criada com sucesso na Enanza! 🎉` +
    `\nBem-vindo à plataforma — estamos felizes em ter você conosco.`,
};