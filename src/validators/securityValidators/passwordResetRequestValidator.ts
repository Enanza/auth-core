/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/passwordResetRequestValidator.ts
 * -----------------------------------------------------------
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const passwordResetRequestValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  /**
   * Schema de validação no teu padrão Laravel-like
   */
  const schema = {
    name: "required|string",
    type: "required|in:email,sms",
    identifier: "required|by:type",
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};