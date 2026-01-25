import { SmsTemplate } from "../smsTypes";
import { OTP_SMS_CONFIG } from "../config/otpSms.config";

/**
 * 📱 Template: Verificação de conta (antes da criação)
 * Enviado quando o usuário informa o número de telefone
 * para confirmar que é válido e realmente pertence a ele.
 */
export const accountVerificationSms: SmsTemplate = {
  subject: "Verificacao de conta",
  body: (data) =>{
    const baseMessage =
      `Ola, ${data.userName || ""}\n` +
      `Iremos verificar o seu telemovel\n` +
      `O ${data.code} sera usado na aplicacao AUTONOMO`;

    // Android OTP Autofill (SMS Retriever)
    if (OTP_SMS_CONFIG.android.enabled && OTP_SMS_CONFIG.android.appHash) {
      return `<#> ${baseMessage}\n${OTP_SMS_CONFIG.android.appHash}`;
    }

    // Fallback (iOS, web, feature phones)
    return baseMessage;
  }
};