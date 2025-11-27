import { SmsType, SmsTemplate } from "./smsTypes";
import { accountVerificationSms } from "./templates/accountVerificationSms";
import { accountCreatedSms } from "./templates/accountCreatedSms";
import { passwordResetSms } from "./templates/passwordResetSms";
import { loginAlertSms } from "./templates/loginAlertSms";

/**
 * 🗺️ Mapeia o tipo de SMS ao seu respectivo template
 */
export const SmsVerificationTemplates: Record<SmsType, SmsTemplate> = {
  [SmsType.ACCOUNT_VERIFICATION]: accountVerificationSms,
  [SmsType.ACCOUNT_CREATED]: accountCreatedSms,
  [SmsType.PASSWORD_RESET]: passwordResetSms,
  [SmsType.LOGIN_ALERT]: loginAlertSms,
};