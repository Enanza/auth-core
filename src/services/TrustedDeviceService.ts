import prisma from "../config/db";
import crypto from "crypto";
import logger from "../utils/logger";
import { VerificationProgressService } from "../services/verificationProgressService";
import { OperationVerificationTypes } from "../jsonSchemas/operationVerificationTypes.schema";
import { VerificationProgressStatus } from "@prisma/client";
import { getVerifiedMethods } from "../utils/helpers";
import geoip from "geoip-lite";

export class TrustedDeviceService {

/**
   * Generate deterministic deviceId based on IP + User-Agent
*/
static generateDeviceId(req: any): string {
    const agent = req.headers["user-agent"] || "unknown_agent";

    const raw = agent;

    return (
        "device_" +
        crypto.createHash("sha256")
            .update(raw)
            .digest("hex")
            .slice(0, 16)
    );
}

/**
   * Normalize and read User-Agent
*/
static normalizeUserAgent(req: any): string {
    return req.headers["user-agent"] || "unknown";
}

/**
   * 🔍 Check if device is recognized (trusted)
   * Returns:
   *   - true  → device is trusted
   *   - {statusCode, body} → deny flow
*/
static async isRecognized(
  userId: bigint,
  req: any
): Promise<true | { statusCode: number; body: any }> {
  const deviceId = this.generateDeviceId(req);

    // 1️⃣ Buscar UserSecurity
    const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
        select: { trusted_devices: true, auth_verification: true }
    });

    if (!security) {
        logger.error(`❌ TrustedDevice: UserSecurity missing for user_id=${userId}`);
        return {
        statusCode: 500,
        body: { message: "Internal server error." }
        };
    }

    // -------------------------------
    // 🔐 2) Verificar configuração de login_mfa
    // -------------------------------
    const authV =
        typeof security.auth_verification === "string"
        ? JSON.parse(security.auth_verification)
        : security.auth_verification || {};

    const loginMfaSettings = authV.login_mfa || {};

    const mfaEnabled = Object.values(loginMfaSettings).some(v => v === true);

    // -------------------------------
    // 🖥 3) Carregar dispositivos confiáveis
    // -------------------------------
    const devices =
        typeof security.trusted_devices === "string"
        ? JSON.parse(security.trusted_devices)
        : security.trusted_devices || {};

    const trusted = Boolean(devices[deviceId]);

    // This guarantees that blocked devices are stopped before any MFA or trusted-device logic.
    if (devices[deviceId]?.status === "blocked") {
        return {
            statusCode: 423,
            body: {
                message: "This device is blocked.",
                device_id: deviceId,
                status: "blocked"
            }
        };
    }

    // -------------------------------
    // ✔ 4) Se MFA está ativo → NUNCA bloquear por dispositivo
    // -------------------------------
    if (mfaEnabled) {
        logger.info(`🔓 Device auto-approved (MFA active) → user_id=${userId}`);
        return true;
    }

    // -------------------------------
    // 🟦 5) MFA desativado → TrustedDevice decide sozinho
    // -------------------------------
    if (trusted) {
        devices[deviceId].last_used_at = new Date().toISOString();

        await prisma.userSecurity.update({
            where: { user_id: userId },
            data: { trusted_devices: devices }
        });

        return true;
    }

    // -------------------------------
    // ❌ 6) Dispositivo não reconhecido + MFA off → iniciar verificação
    // -------------------------------
    logger.warn(
        `⚠️ Untrusted device (MFA disabled) for user_id=${userId}, device_id=${deviceId}`
    );

    // VERIFICAR SE JÁ HÁ UM PROGRESSO ATIVO
    const existingProgress = await prisma.verificationProgress.findFirst({
        where: {
            user_id: userId,
            operation: OperationVerificationTypes.TRUSTED_DEVICE,
            expiresAt: { gt: new Date() }
        },
        orderBy: {
            id: "desc"   // 👈 ordenação decrescente
        }
    });

    if (existingProgress) {

        if(existingProgress.status == VerificationProgressStatus.pending){
            logger.warn(
            `⏳ TrustedDevice: active progress already running for user_id=${userId}, token=${existingProgress.token}`
            );

            return {
                statusCode: 428, // Precondition Required
                body: {
                    message: "A recovery Unrecognized device process is already in progress.",
                    device_id: deviceId,
                    token: existingProgress.token,
                    methods: existingProgress.progress
                }
            };
        }

        if(existingProgress.status == VerificationProgressStatus.completed){
            logger.info(`Device verification already completed. Registering device_id=${deviceId} for user_id=${userId}`);

            // Registra o dispositivo automaticamente
            await this.registerDevice(userId, req);

            // // invalidar imediatamente
            await prisma.verificationProgress.update({where: { id: existingProgress.id }, data: {expiresAt: new Date()}});

            return true;
        }
        
    }

    const activeMethods = await getVerifiedMethods(userId);

    // Criar progresso de verificação
    const progressResponse =
        await VerificationProgressService.createNewProgress(
        userId,
        OperationVerificationTypes.TRUSTED_DEVICE,
        activeMethods
        );

    if (!progressResponse) {
        logger.error(
        `❌ Failed to create recognize_device progress for user_id=${userId}`
        );
        return {
        statusCode: 500,
        body: { message: "Internal server error." }
        };
    }

    return {
        statusCode: 428, // Precondition Required
        body: {
        message: "Unrecognized device. Verification required.",
        device_id: deviceId,
        token: progressResponse.token,
        methods: activeMethods
        }
    };
}

    /**
     * Register a new trusted device after MFA success
    */
    static async registerDevice(
        userId: bigint,
        req: any,
        status: "trusted" | "blocked" = "trusted"
    ) {
        const deviceId = this.generateDeviceId(req);
        const agent = this.normalizeUserAgent(req);
        const ip =
            req.ip ||
            req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
            "unknown";

        const geo = ip !== "unknown" ? geoip.lookup(ip) : null;

        const location = geo
            ? {
                city: geo.city || null,
                region: geo.region || null,
                country: geo.country || null,
                timezone: geo.timezone || null,
            }
            : null;

        const existing = await prisma.userSecurity.findUnique({
            where: { user_id: userId },
            select: { trusted_devices: true },
        });

        const devices =
            typeof existing?.trusted_devices === "string"
            ? JSON.parse(existing.trusted_devices)
            : existing?.trusted_devices || {};

        // Se já existe, mantém dados antigos e só atualiza o necessário
        devices[deviceId] = {
            ...(devices[deviceId] || {}),

            ip,
            agent,
            location,
            friendly_name: req.body?.friendly_name || devices[deviceId]?.friendly_name || null,

            registered_at:
            devices[deviceId]?.registered_at || new Date().toISOString(),

            last_used_at: new Date().toISOString(),

            status,
        };

        await prisma.userSecurity.update({
            where: { user_id: userId },
            data: { trusted_devices: devices },
        });

        logger.info(
            `TrustedDevice saved: user_id=${userId}, device_id=${deviceId}, status=${status}`
        );

        return deviceId;
    }

    static async isDeviceBlocked(userId: bigint, userAgent: string): Promise<boolean> {
        const deviceId = crypto.createHash("sha256")
            .update(userAgent)
            .digest("hex")
            .slice(0, 16);

        const security = await prisma.userSecurity.findUnique({
            where: { user_id: userId },
            select: { trusted_devices: true }
        });

        if (!security) return false;

        const devices =
            typeof security.trusted_devices === "string"
            ? JSON.parse(security.trusted_devices)
            : security.trusted_devices || {};

        return devices[`device_${deviceId}`]?.status === "blocked";
    }

}