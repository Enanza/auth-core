import { accountCreatedEmail } from "./templates/accountCreatedEmail";
import { passwordResetEmail } from "./templates/passwordResetEmail";
import { accountVerificationEmail } from "./templates/accountVerificationEmail";
import { IdentityVerificationEmail } from "./templates/identityVerificationEmail";
import { EmailTemplate } from "./emailTypes";

/**
 * 📧 Mapeia operações → funções geradoras de templates
 * Cada template sabe o que fazer com os dados recebidos
 */
const map: Record<string, (emailPayload: any) => Promise<EmailTemplate>> = {
  "user:create": accountVerificationEmail,
  "password:update": passwordResetEmail,
  "user:created": accountCreatedEmail,
  "user:login": IdentityVerificationEmail,
  "user:verification_method": IdentityVerificationEmail,
};

/**
 * Retorna a função geradora de template conforme a operação
 */
export function emailTemplateMapper(operation: string) {
  return map[operation];
}