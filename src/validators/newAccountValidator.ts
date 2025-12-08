/**
 * ===========================================================
 * 📁 File: src/validators/newAccountValidator.ts
 * -----------------------------------------------------------
 * Validates user creation data using the custom validator 
 * engine
 * ===========================================================
*/
import { validate } from "../core/validatorService";

export const newAccountValidator = async (req: any, res: any, next: any) => {
  // Extract data from request body
  const data = req.body;

  // Validation Rules schema
  const schema = {
    name: "required|min:3|max:50|alpha_spaces",
    type: "required|in:email,sms",
    identifier: "required|by:type|unique:loginIdentifier,value",
    password: "required|min:8|max:20|uppercase|lowercase|number|symbol",
  };

  // Run the validation rules
  const errors = await validate(data, schema);

  // If any rule fails, return HTTP 422 with formatted errors
  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  // All validations passed → proceed to the controller
  next();
};