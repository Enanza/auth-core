/**
 * ===========================================================
 * 📁 File: src/core/validator/messages.ts
 * -----------------------------------------------------------
 * Centralized default validation messages for all rules.
 * Used by the custom validation engine to replace placeholders
 * like ":field" and ":param" dynamically, similar to Laravel.
 * ===========================================================
*/
export const defaultMessages = {
  // 📌 Basic rules
  required: "The :field field is required.",
  min: "The :field must be at least :param characters.",
  max: "The :field may not be greater than :param characters.",

  // 📩 Format and type validation
  email: "The :field must be a valid email address.",
  numeric: "The :field must be numeric.",
  phone: "The :field must be a valid phone number.",
  in: "The :field must be one of: :param.",

  // 🔠 Text and character rules
  alpha_spaces: "The :field may contain only letters and spaces.",
  uppercase: "The :field must contain at least one uppercase letter.",
  lowercase: "The :field must contain at least one lowercase letter.",
  number: "The :field must contain at least one number.",
  symbol: "The :field must contain at least one special character (@$!%*?&).",

  // 🔐 Authentication and relational rules
  by: "The :field format is invalid based on its type.",
  unique: "The :field has already been taken.",
  //exists: "The selected :field is invalid.",

  // 🧱 Generic fallback
  default: "The :field is invalid.",
};