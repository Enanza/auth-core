/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/authVerificationValidator.ts
 * -----------------------------------------------------------
 * Valida dados para atualização de auth_verification usando 
 * o motor de validação customizado.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const authVerificationValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  /**
   * Estrutura do request esperado:
   * {
   *    path: "login_mfa" | "password_mfa" | "delete_account_mfa"
   *    key: "sms" | "email" | "google_auth"
   *    value: true | false | null
   * }
   */

  const schema = {
    key: "required|string",
    path: "required|string",
    value: "required|boolean",
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};