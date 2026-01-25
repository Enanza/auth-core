// src/notifications/sms/config/otpSms.config.ts
/**
 * 📱 Configuracao para SMS OTP (One-Time Password)
 * Utilizado para funcionalidades como verificacao de conta e recuperacao de senha.
 */
export const OTP_SMS_CONFIG = {
  android: {
    enabled: true,
    appHash: process.env.ANDROID_OTP_APP_HASH || "", // preenchido quando front-end enviar
  },
  ios: {
    enabled: true,
  },
};