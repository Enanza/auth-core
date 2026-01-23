import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Conta criada com sucesso
 * Enviado após o registro do usuário.
 */
export const accountCreatedSms: SmsTemplate = {
  subject: "Conta criada com sucesso",
  body: (data) =>
    `Ola ${data.userName}, a tua conta foi criada com sucesso na Enanza!` +
    `\nBem-vindo a plataforma — estamos felizes em ter voce conosco.`,
};