import { SmsTemplate } from "../smsTypes";

export const passwordResetSms: SmsTemplate = {
  subject: "Recuperação de senha",
  body: (data) => 
    `Olá ${data.userName}, o teu código de recuperação é: ${data.code}. 
     Ele expira em 10 minutos.`,
};