import { Router } from "express";
import { VerificationController } from "../controllers/verificationController";
import { verifyIdentityValidator, verifiyAuthenticatorAppValidator } from "../validators";
import { resendVerificationCodeValidator } from "../validators/verificationValidators/resendVerificationValidator";

const router = Router();

// Confirmar código de verificação
router.post("/verify/identity", verifyIdentityValidator, VerificationController.verify);

// Confirmar código de Aplicação Autenticador
router.post("/verify/authenticator", verifiyAuthenticatorAppValidator, VerificationController.verifyAuthenticator);

router.post(
  "/resend-verification-code",
  resendVerificationCodeValidator,
  VerificationController.resend
);

export default router;