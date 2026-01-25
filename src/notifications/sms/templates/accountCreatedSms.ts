import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Conta criada com sucesso
 * Enviado após o registro do usuário.
 */
export const accountCreatedSms: SmsTemplate = {
  subject: "Conta criada com sucesso",
  body: (data) =>
    `A sua conta foi criada com sucesso, ${data.userName}.\n` +
    `A aplicacao AUTONOMO esta pronta e segura para si.\n` +
    `Explore agora e aproveite as funcionalidades a sua disposicao.`,
};