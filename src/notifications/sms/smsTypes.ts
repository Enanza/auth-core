/**
 * Tipos de SMS disponíveis (identificadores)
 */
export enum SmsType {
    ACCOUNT_VERIFICATION = "account_verification",
    ACCOUNT_CREATED = "account_created",
    LOGIN_ALERT = "login_alert",
    PASSWORD_RESET = "password_reset",
}

/**
 * Estrutura de um template SMS
 * (semelhante ao EmailTemplate, mas simplificada)
 */
export interface SmsTemplate {
    subject?: string;  // opcional — alguns provedores permitem um título curto
    body: string | ((data: Record<string, any>) => string);
}