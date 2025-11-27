/**
 * ===========================================================
 * 📁 File: src/routes/userRoutes.ts
 * -----------------------------------------------------------
 * Validates user creation data using the custom validator 
 * engine
 * ===========================================================
*/
import { Router } from "express";
import { store } from "../controllers/userController";
import { newAccountValidator } from "../validators";

const router = Router();

// Create New User Route
router.post("/users", newAccountValidator, store);

export default router;