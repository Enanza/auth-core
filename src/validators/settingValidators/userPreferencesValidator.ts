// src/validators/user/preferencesUpdateValidator.ts
import { validate } from "../../core/validatorService";

export const userPreferencesValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  if (!data || typeof data !== "object" || Object.keys(data).length === 0) {
    return res.status(422).json([
      { field: "preferences", key: "empty_body", message: "At least one field must be provided." }
    ]);
  }

  // ⚡ Regras no estilo Laravel (com sometimes incluído)
  const schema = {
      language: "sometimes|in:en_US,pt_AO,es_ES,fr_FR,zh_CN",
      theme: "sometimes|in:light,dark",
      session_timeout: "sometimes|integer|min:5|max:60",
      timezone: "sometimes|string",
      notifications: "sometimes|object|keys:email,sms|types:email:boolean,sms:boolean",
  };

  // Valida somente campos presentes
  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};