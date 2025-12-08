/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/verificationRequestValidator.ts
 * -----------------------------------------------------------
 * Validates verification requests (pre-login, pre-signup)
 * using the custom Laravel-style validator engine.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const verificationRequestValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  /**
   * Schema de validação
  */
  const schema = {
    token: "required|string",
    operation: "required|string",
    key: "required|string|in:email,sms",
  };

  // Executa validação
  const errors = await validate(data, schema);

  // Se falhar, retorna o formato padrão IAM-BACKEND
  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};