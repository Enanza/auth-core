/**
 * ===========================================================
 * 📁 File: src/validators/auth/loginValidator.ts
 * -----------------------------------------------------------
 * Validates user login data using Laravel-style custom rules.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

/**
 * ✅ Validates login credentials
 * - Uses built-in rules (email, sms, string, min, max, etc.)
 * - Keeps logic declarative and reusable
 */
export const loginValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  /**
   * 💡 A regra “by:type” é resolvida dinamicamente
   * Exemplo:
   *   identifier: "required|by:type"
   *   → Se type = "email", valida com regex de e-mail
   *   → Se type = "sms", valida com regex internacional (+244...)
   */
  const schema = {
    type: "required|string|in:email,sms",
    identifier: "required|string|by:type",
    password: "required|string|min:8|max:20",
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};