import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Alerta de novo login
 * Enviado quando um login é realizado a partir de um novo dispositivo ou local.
 */
export const loginAlertSms: SmsTemplate = {
  subject: "Alerta de login",
  body: (data) =>
    `Detetamos um novo login na sua conta Enanza.\n` +
    `Local: ${data.location || "desconhecido"} | ` +
    `Dispositivo: ${data.device || "nao identificado"}\n` +
    `Data: ${data.date || new Date().toLocaleString()}\n` +
    `Se nao foi voce, altere a sua senha imediatamente.`,
};