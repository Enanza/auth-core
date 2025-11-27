// src/routes/authRoutes.ts
import { Router } from "express";
import { login, logout, logoutAll, listSessions } from "../controllers/authController";
import { loginValidator } from "../validators";
import { authValidator } from "../validators/auth/authValidator";

const router = Router();

// Login
router.post("/auth", loginValidator, login);

// Logout Current
router.post("/auth/logout", authValidator, logout);

// Logout All
router.post("/auth/logout-all", authValidator, logoutAll);

// List all Sessions
router.get("/auth/sessions", authValidator, listSessions);

export default router;