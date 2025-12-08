/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/userVerificationMethodValidator.ts
 * -----------------------------------------------------------
 * Validates the verification method ("email" or "sms")
 * using the custom validation engine
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const userVerificationMethodValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  // 🧩 Schema de validação no estilo IAM
  const schema = {
    type: "required|in:email,sms",
    identifier: "required|by:type|email_if:email|sms_if:sms",
  };

  // 🧪 Execução da validação
  const errors = await validate(data, schema);

  // ❌ Caso hajam erros → responde 422 no formato do IAM
  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  // ✔ Tudo ok → segue para controller
  next();
};