// src/services/accessTokenService.ts
import prisma from "../config/db";
import { addMinutes } from "date-fns";

export class AccessTokenService {
  /**
   * 🪪 Cria e registra um novo access token
   */
  static async createToken(userId: number, tokenId: string, userAgent?: string, ip?: string) {
    // ⏳ Busca o tempo de sessão do usuário
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { user_preferences: true },
    });

    const sessionTimeout =
      (user?.user_preferences as any)?.session_timeout ?? 15; // minutos

    const expiresAt = addMinutes(new Date(), sessionTimeout);

    const accessToken = await prisma.accessToken.create({
      data: {
        user_id: BigInt(userId),
        token_id: tokenId,
        expires_at: expiresAt,
        ip_address: ip ?? null,
        user_agent: userAgent ?? null,
      },
    });

    return accessToken;
  }

  /**
   * 🔍 Busca um token ativo e verifica expiração
   */
  static async validateToken(tokenId: string) {
    const token = await prisma.accessToken.findUnique({
      where: { token_id: tokenId },
    });

    if (!token || token.revoked) return null;

    if (new Date(token.expires_at) < new Date()) return null;

    return token;
  }

  /**
   * 🔁 Atualiza expiração silenciosamente (sem mudar JWT)
   */
  static async refreshIfNeeded(tokenId: string, userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { user_preferences: true },
    });

    const sessionTimeout =
      (user?.user_preferences as any)?.session_timeout ?? 15; // padrão 15 min

    const newExpiry = addMinutes(new Date(), sessionTimeout);

    await prisma.accessToken.update({
      where: { token_id: tokenId },
      data: {
        expires_at: newExpiry,
        last_refreshed: new Date(),
      },
    });

    return newExpiry;
  }

  /**
   * 🚫 Revoga token (logout, reset de senha etc.)
   */
  static async revokeToken(tokenId: string) {
    await prisma.accessToken.update({
      where: { token_id: tokenId },
      data: { revoked: true },
    });
  }

   /**
   * 🚪 Encerra todas as sessões ativas de um usuário
   */
  static async endSession(userId: number) {
    return prisma.accessToken.updateMany({
      where: { user_id: BigInt(userId), revoked: false },
      data: { revoked: true, updated_at: new Date() },
    });
  }
}