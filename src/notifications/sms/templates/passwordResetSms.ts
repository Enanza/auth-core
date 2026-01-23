import { SmsTemplate } from "../smsTypes";

export const passwordResetSms: SmsTemplate = {
  subject: "Recuperacao de senha",
  body: (data) => 
    `Ola ${data.userName}, o teu codigo de recuperacao e: ${data.code}. 
     Ele expira em 10 minutos.`,
};