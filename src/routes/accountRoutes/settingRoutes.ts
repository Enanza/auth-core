import express from "express";
import { authValidator } from "../../validators/auth/authValidator";

import { jsonStructureValidator } from "../../middlewares/jsonStructureValidator";
import { UserPreferencesSchemaPaths } from "../../jsonSchemas/userPreferences.schema";

import { userPreferencesValidator } from "../../validators";
import { UserPreferencesController } from "../../controllers/UserControllers/UserPreferencesController";

const router = express.Router();

// Atualiza as preferências do usuário
router.put(
  "/users/preferences",
  authValidator,             // 🔒 requer autenticação
  jsonStructureValidator(UserPreferencesSchemaPaths), // 🔎 valida apenas chaves
  userPreferencesValidator,   // ✅ valida o JSON
  UserPreferencesController.update // 🧠 controller que grava no banco
);

// Ver configurações de segurança
router.get("/users/preferences", authValidator, UserPreferencesController.show);

export default router;