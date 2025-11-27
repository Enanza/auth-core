// src/middlewares/conditionalAuthValidator.ts
import { Request, Response, NextFunction } from "express";
import { authValidator } from "./authValidator";

/**
 * ✅ Middleware condicional que aplica `authValidator`
 * apenas se o campo `key` NÃO for "login_mfa".
 */
export const conditionalAuthValidator = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Campo que não precisam de autenticação
    const allowedOperations = ["user:login", "password:reset", "trusted:device"];

    if (allowedOperations.includes(req.body?.operation)) {
      return next();
    }


    // Caso contrário, executa o middleware normal de autenticação
    return authValidator(req, res, next);
  } catch (error) {
    console.error("❌ conditionalAuthValidator error:", error);
    return res.status(500).json({
      error: "Erro interno ao processar autenticação condicional.",
    });
  }
};