// src/validators/auth/userUpdateValidator.ts

// Este documento é apenas para identificar regras para o tipo Update

import { validate } from "../../core/validatorService";

export const userStoreValidator = async (req: any, res: any, next: any) => {
  const data = req.body;

  const schema = {
    name: "required|min:3|max:50|alpha_spaces",
    type: "required|in:email,sms,username",
    identifier: "required|by:type|unique:loginIdentifier,value,except:" + req.params.id,
    password: "required|min:8|max:20|uppercase|lowercase|number|symbol",
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};