import { SmsTemplate } from "../smsTypes";
import { OTP_SMS_CONFIG } from "../config/otpSms.config";

export const passwordResetSms: SmsTemplate = {
  subject: "Recuperacao de senha",
  body: (data) => {
    const baseMessage =
      `Ola, ${data.userName || ""}\n` +
      `Iremos confirmar a recuperacao da sua senha\n` +
      `O ${data.code} sera usado na aplicacao AUTONOMO`;

    // Android OTP Autofill
    if (OTP_SMS_CONFIG.android.enabled && OTP_SMS_CONFIG.android.appHash) {
      return `${baseMessage}\n${OTP_SMS_CONFIG.android.appHash}`;
    }

    // Fallback (manual)
    return baseMessage;
  },
};