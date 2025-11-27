import jwt from "jsonwebtoken";
import crypto from "crypto";
import { AccessTokenService } from "./accessTokenService";

export class JwtService {
  private static readonly secret = process.env.JWT_SECRET!;

  /**
   * 🔐 Gera token JWT sem expiração interna
   * O controle de expiração é feito pelo AccessTokenService
   */
  static async sign(
    payload: Record<string, any>, // 👈 agora genérico
    req?: any
  ): Promise<string> {
    if (!this.secret) throw new Error("JWT_SECRET não configurado no .env");

    // 🔑 Identificador único (JTI)
    const tokenId = crypto.randomUUID();

    // 🚫 Sem expiração embutida no JWT
    const token = jwt.sign({ ...payload, jti: tokenId }, this.secret);

    // 🌍 Captura IP e user-agent
    const userAgent = req?.headers["user-agent"];
    const ip = req?.ip;

    // 💾 Registra token no banco (continua usando userId normalmente)
    if (payload.userId) {
      await AccessTokenService.createToken(payload.userId, tokenId, userAgent, ip);
    }

    return token;
  }

  static verify<T extends object>(token: string): T {
    if (!this.secret) throw new Error("JWT_SECRET não configurado no .env");
    return jwt.verify(token, this.secret) as T;
  }
}