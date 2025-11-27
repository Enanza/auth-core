import { TrustedDeviceService } from "../../services/TrustedDeviceService";

// 🔐 Tentativas de login por identifier + device
const loginAttempts = new Map();

/**
 * Controle de tentativas de login por dispositivo
 * 
 * @param type        -> email | sms
 * @param identifier  -> o valor digitado (email/phone/etc)
 * @param userAgent   -> user-agent do request
 * @param userId      -> id do user (opcional, só usado para consultar service)
 * 
 * @returns { attempts, remaining, status }
 */
export async function checkLoginAttempt(
  type: string,
  identifier: string,
  userAgent: string,
  userId?: bigint
) {
  const maxAttempts = 5;
  const key = `${type}-${identifier}-${userAgent}`;

  // 1️⃣ SE O USER TEM ID, VERIFICAR SE O DEVICE JÁ ESTÁ BLOQUEADO
  if (userId) {
    const isBlocked = await TrustedDeviceService.isDeviceBlocked(
      userId,
      userAgent
    );

    if (isBlocked) {
      return {
        attempts: maxAttempts,
        remaining: 0,
        status: "blocked"
      };
    }
  }

  // 2️⃣ BUSCAR TENTATIVAS PREVIAS
  const record = loginAttempts.get(key) || { attempts: 0 };
  record.attempts += 1;

  loginAttempts.set(key, record);

  const remaining = maxAttempts - record.attempts;

  // 3️⃣ SE EXCEDEU
  if (record.attempts >= maxAttempts) {
    return {
      attempts: record.attempts,
      remaining: 0,
      status: "exceeded"
    };
  }

  // 4️⃣ AINDA PODE TENTAR
  return {
    attempts: record.attempts,
    remaining,
    status: "ok"
  };
}