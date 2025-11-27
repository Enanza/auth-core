import express from "express";
import { PasswordResetController } from "../../controllers/SecurityControllers/passwordResetController";
import { passwordResetRequestValidator, passwordUpdateValidator } from "../../validators";

const router = express.Router();

/**
 * Solicitar reset de senha
 */

// Request reset
router.post("/password-reset/request", passwordResetRequestValidator, PasswordResetController.requestReset);

// Confirmar reset
router.post("/password-reset/confirm", passwordUpdateValidator, PasswordResetController.confirmReset);

export default router;