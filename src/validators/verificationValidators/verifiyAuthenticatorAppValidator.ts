/**
 * ===========================================================
 * 📁 File: src/validators/verificationValidators/verifiyAuthenticatorAppValidator.ts
 * -----------------------------------------------------------
 * Validates identity verification data using the custom 
 * Laravel-style validator.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const verifiyAuthenticatorAppValidator = async (req: any, res: any, next: any) => {
  // Extract request body
  const data = req.body;

  // Validation Rules Schema
  const schema = {
    token: "required|string",
    type: "required|string|in:google_auth,authy",
    code: "required|length:6|numeric",
  };

  // Run all validation rules
  const errors = await validate(data, schema);

  // If any rule fails → return 422 with formatted errors
  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  // All validations passed → continue to controller
  next();
};