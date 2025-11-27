import { SmsTemplate } from "../smsTypes";

/**
 * 📱 Template: Alerta de novo login
 * Enviado quando um login é realizado a partir de um novo dispositivo ou local.
 */
export const loginAlertSms: SmsTemplate = {
  subject: "Alerta de login",
  body: (data) =>
    `🔐 Detetámos um novo login na tua conta Enanza.` +
    `\nLocal: ${data.location || "desconhecido"}` +
    `\nDispositivo: ${data.device || "não identificado"}` +
    `\nData: ${data.date || new Date().toLocaleString()}` +
    `\nSe foste tu, podes ignorar este alerta. Caso contrário, altera a tua senha imediatamente.`,
};