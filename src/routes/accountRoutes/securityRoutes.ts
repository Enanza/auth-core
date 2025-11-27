import { Router } from "express";
import { multiFaGoogleController } from "../../controllers/SecurityControllers/MFaControllers/multiFaGoogleController ";
import { multiFaSimpleController } from "../../controllers/SecurityControllers/MFaControllers/multiFaSimpleController";
import { authValidator } from "../../validators/auth/authValidator";
import { securityController } from "../../controllers/SecurityControllers/securityController";
import { AuthVerificationController } from "../../controllers/SecurityControllers/authVerificationController";
import { VerificationProgressController } from "../../controllers/SecurityControllers/verificationProgressController";
import { conditionalAuthValidator } from "../../validators/auth/conditionalAuthValidator";
import { UserVerificationMethodController } from "../../controllers/SecurityControllers/userVerificationMethodController";
import { SecurityDeviceController } from "../../controllers/SecurityControllers/securityDeviceController";

import { 
    multiFaSimpleValidator,
    multiFaAppValidator,
    multiFaAppVerifyValidator,
    authVerificationValidator,
    verificationRequestValidator, 
    userVerificationMethodValidator
} from "../../validators";

const router = Router();


/**
 * 🧩 Rotas principais de segurança do usuário
 * Protegidas por autenticação JWT
 */
router.get("/security", authValidator, securityController.index);

/**
 * 🧩 Rotas de autenticação em dois fatores (2FA)
 * Todas protegidas com JWT
 */

// 🟢 Google Authenticator MFA
router.post("/security/mfa/app/initiate", authValidator, multiFaAppValidator, multiFaGoogleController.initiate); // gerar segredo + QR
router.post("/security/mfa/app/verify", authValidator, multiFaAppVerifyValidator, multiFaGoogleController.verify);     // verificar token TOTP
router.delete("/security/mfa/app/disable", authValidator, multiFaAppValidator, multiFaGoogleController.disable); // desativar Google Auth

// 🟢 MFA
router.post("/security/mfa/enable", authValidator, multiFaSimpleValidator, multiFaSimpleController.enable); // ativar verificação por email
router.delete("/security/mfa/disable", authValidator, multiFaSimpleValidator, multiFaSimpleController.disable); // desativar verificação por email

// ✏️ Atualizar parte específica do JSON auth_verification
router.patch(
  "/security/auth-verification", authValidator,
  authVerificationValidator, 
  AuthVerificationController.update
);

// 📨 Solicita código de verificação
router.post(
  "/security/verification-request",
  conditionalAuthValidator,
  verificationRequestValidator,
  VerificationProgressController.requestVerification
);

/**
 * 🧩 Rotas para Adicionar Metodos de Verificações
 * Todas protegidas com JWT
 */
router.get("/security/user-verification-methods", authValidator, UserVerificationMethodController.index);
router.post("/security/user-verification-methods", authValidator, userVerificationMethodValidator, UserVerificationMethodController.store);

router.delete(
  "/security/devices/:deviceId",
  authValidator,
  SecurityDeviceController.remove
);

export default router;