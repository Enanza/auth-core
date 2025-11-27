// src/middlewares/authValidator.ts
import { Request, Response, NextFunction } from "express";
import { JwtService } from "../../services/jwtService";
import { AccessTokenService } from "../../services/accessTokenService";
import logger from "../../utils/logger";

/**
 * 🛡️ Middleware de autenticação JWT.
 * - Valida o token e verifica se ainda está ativo no banco.
 * - Renova o tempo de expiração silenciosamente com base nas preferências do usuário.
 */
export const authValidator = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Token not provided or invalid.." });
    }

    const token = authHeader.split(" ")[1];

    // 🔐 Decodifica o token JWT
    const decoded = JwtService.verify<{ userId: number; email: string; jti?: string }>(token);

    // 🧩 Verifica JTI obrigatória
    if (!decoded.jti) {
      return res.status(401).json({ message: "Unidentified token (jti)." });
    }

    const tokenRecord = await AccessTokenService.validateToken(decoded.jti);
    if (!tokenRecord) {
      return res.status(401).json({ message: "Token expired or revoked.." });
    }

    // 🔁 Atualiza expiração silenciosamente
    await AccessTokenService.refreshIfNeeded(decoded.jti, decoded.userId);

    // ✅ Injeta usuário
    (req as any).user = {
      id: decoded.userId,
      email: decoded.email,
    };

    // 🔑 FALTAVA ISTO — AGORA O LOGOUT FUNCIONA
    (req as any).tokenJti = decoded.jti;

    return next();
  } catch (error: any) {
    logger.error("❌ Erro ao validar token:", error.message);
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};