/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/passwordUpdateValidator.ts
 * -----------------------------------------------------------
 * Validates password update request using the custom 
 * Laravel-style validator engine.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const passwordUpdateValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  /**
   * Schema de validação no teu padrão Laravel-like
   */
  const schema = {
    token: "required|string",
    new_password: "required|min:8|max:20|uppercase|lowercase|number|symbol",
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};