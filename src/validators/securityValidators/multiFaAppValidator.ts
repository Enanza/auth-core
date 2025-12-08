/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/multiFaAppValidator.ts
 * -----------------------------------------------------------
 * Validates the type authentication app method ("google" or "authy")
 * using the custom validation engine
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

export const multiFaAppValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  // 🧩 Schema de validação no estilo IAM
  const schema = {
    type: "required|in:google,authy"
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