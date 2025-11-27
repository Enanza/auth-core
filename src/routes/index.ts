// src/routes/index.ts
import express from "express";
import authRoutes from "./authRoutes";
import userRoutes from "./userRoutes";
import verificationRoutes from "./verificationRoutes";
import passwordResetRoutes from "./accountRoutes/passwordResetRoutes";
import profileRoutes from "./accountRoutes/profileRoutes";
import settingRoutes from "./accountRoutes/settingRoutes";
import securityRoutes from "./accountRoutes/securityRoutes";

const router = express.Router();

// Aqui entra /users e /auth
router.use("/", authRoutes);
router.use("/", profileRoutes);
router.use("/", settingRoutes);
router.use("/", userRoutes);
router.use("/", verificationRoutes);
router.use("/", passwordResetRoutes);
router.use("/", securityRoutes);

export default router;