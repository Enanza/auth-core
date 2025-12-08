/**
 * ===========================================================
 * 📁 File: src/validators/verificationValidators/resendVerificationCodeValidator.ts
 * -----------------------------------------------------------
 * Validates resend verification code request using the custom 
 * Laravel-style validator.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";
import logger from "../../utils/logger";

export const resendVerificationCodeValidator = async (req: any, res: any, next: any) => {

  const data = req.body;

  /**
   * Schema de validação no padrão Laravel Style
   */
  const schema = {
    type: "required|string|in:email,sms",
    identifier: "required|string|by:type|exists:verifications,identifier,status:PENDING,expiresAt:valid",
  };

  logger.info(`[VerificationService] identifier value: ${data.identifier}`);


  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};