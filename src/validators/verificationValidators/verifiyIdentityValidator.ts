/**
 * ===========================================================
 * 📁 File: src/validators/verificationValidators/verifyIdentityValidator.ts
 * -----------------------------------------------------------
 * Validates identity verification data using the custom 
 * Laravel-style validator.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const verifyIdentityValidator = async (req: any, res: any, next: any) => {
  // Extract request body
  const data = req.body;

  // Validation Rules Schema
  const schema = {
    type: "required|string|in:email,sms",
    identifier: "required|string|by:type|exists:verifications,identifier,status:PENDING,expiresAt:valid",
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