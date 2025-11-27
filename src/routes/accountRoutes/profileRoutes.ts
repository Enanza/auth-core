import express from "express";
import { ProfileController } from "../../controllers/profileController";
import { upload, uploadFileValidator } from "../../validators";
import { authValidator } from "../../validators/auth/authValidator";

const router = express.Router();

// Mostrar usuário
router.get("/view/profile", authValidator, ProfileController.viewProfile);

// ✅ Atualizar imagem de perfil
router.post(
  "/profile/upload-image",
  authValidator,
  upload.single("image"),
  uploadFileValidator,     // valida tipo, tamanho, existência
  ProfileController.updateProfileImage
);

// 🗑️ Remover imagem de perfil
router.delete("/profile/remove-image", authValidator, ProfileController.deleteProfileImage);

export default router;