import prisma from "../config/db";
import logger from "../utils/logger";
import { UserSecurityDefaults } from "../jsonSchemas/userSecurity.schema";
import { UserPreferencesDefaults } from "../jsonSchemas/userPreferences.schema";

/**
 * 🧩 Serviço responsável por inicializar estruturas padrão
 * para novos usuários após o registro.
 *
 * Inclui:
 *  - user_security (multi_fa, auth_verification, etc.)
 *  - user_preferences (tema, idioma, timezone, notificações, etc.)
 *  - user_verification_methods (email verificado inicial)
 *
 * 👉 Deve ser chamado logo após a criação de um novo usuário.
 */
export class UserBootstrapService {
  /**
   * 🛡️ Inicializa o registro na tabela `user_securities`
   * Cria todas as colunas JSON com valores padrão.
   */
  static async initializeUserSecurity(userId: bigint) {
    try {
      await prisma.userSecurity.create({
        data: {
          user_id: userId,
          ...UserSecurityDefaults,
        },
      });

      logger.info(`✅ [Bootstrap] UserSecurity criado para user_id=${userId}`);
    } catch (error: any) {
      logger.error(
        `❌ [Bootstrap] Falha ao inicializar UserSecurity para user_id=${userId}:`,
        error.message
      );
      throw error;
    }
  }

  /**
   * ⚙️ Inicializa as preferências padrão do usuário (campo JSON em `User`)
   * Define idioma, tema, timezone e notificações padrão.
  */
  static async initializeUserPreferences(userId: bigint) {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { user_preferences: UserPreferencesDefaults },
      });

      logger.info(`✅ [Bootstrap] UserPreferences inicializado para user_id=${userId}`);
    } catch (error: any) {
      logger.error(
        `❌ [Bootstrap] Falha ao inicializar UserPreferences para user_id=${userId}:`,
        error.message
      );
      throw error;
    }
  }

  /**
   * 📧 Registra automaticamente o e-mail ou telefone do usuário como verificado
   * e adiciona auth_verification.verification_method.{type}: true
   */
  static async initializeUserVerification(userId: bigint) {
    try {
      // 📬 Busca o identificador principal (email ou phone)
      const identifier = await prisma.loginIdentifier.findFirst({
        where: { user_id: userId },
        select: { type: true, value: true },
      });

      if (!identifier) {
        logger.warn(`⚠️ [Bootstrap] Usuário ${userId} não possui identificador.`);
        return;
      }

      // 1️⃣ Cria ou atualiza o registro em user_verification_methods
      await prisma.userVerificationMethod.upsert({
        where: {
          user_id_type: { user_id: userId, type: identifier.type },
        },
        update: {
          value: identifier.value,
          verified_at: new Date(),
          status: true,
        },
        create: {
          user_id: userId,
          type: identifier.type,
          value: identifier.value,
          verified_at: new Date(),
          status: true,
        },
      });

      logger.info(
        `✅ [Bootstrap] Método '${identifier.type}' verificado registrado para user_id=${userId}`
      );

    } catch (error: any) {
      logger.error(
        `❌ [Bootstrap] Falha ao registrar método verificado para user_id=${userId}:`,
        error.message
      );
      throw error;
    }
  }

  /**
   * 🚀 Executa a inicialização completa
   * Cria segurança, preferências e registro de verificação de email.
   */
  static async initializeAll(userId: bigint) {
    try {
      await Promise.all([
        await this.initializeUserSecurity(userId),
        await this.initializeUserPreferences(userId),
        await this.initializeUserVerification(userId),
      ]);

      logger.info(`🎉 [Bootstrap] Inicialização completa concluída para user_id=${userId}`);
    } catch (error) {
      logger.error(
        `❌ [Bootstrap] Erro geral ao inicializar dados do usuário (id=${userId})`,
        error
      );
      throw error;
    }
  }
}