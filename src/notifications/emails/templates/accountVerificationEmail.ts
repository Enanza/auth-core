import { EmailTemplate } from "../emailTypes";
import { baseEmailLayout } from "../baseEmailLayout";

/**
 * Template de e-mail para criação de conta (pré-verificação)
 * @param data_verification - Registro completo da verificação
 * @param userName - Nome do usuário (opcional, resolvido previamente)
 */
export async function accountVerificationEmail (emailPayload: any): Promise<EmailTemplate> {

  const { code, userName } = emailPayload;

  // 🔍 Determina o nome do usuário:
  const displayName = userName || "Utilizador";

  const innerContent = `
      <h2 style="color:#28a745;">Confirme o seu e-mail</h2>
      <p style="font-size:15px;color:#333;">Olá, <b>${displayName}</b> 👋</p>
      <p style="font-size:15px;color:#333; text-align:justify;">
          Seja bem-vindo à <b>Enanza IAM</b> — a sua nova plataforma de autenticação segura.
          Para ativar a sua conta, insira o código abaixo na página de verificação:
      </p>
        <div style="text-align:left;margin:30px 0;">
          <div style="display:inline-block;background:#28a745;color:#fff;font-size:20px;font-weight:bold;padding:10px 35px;border-radius:8px;letter-spacing:4px;">
            ${code}
          </div>
        </div>
        <p style="font-size:12px;color:#555 text-align:justify;">
          Este código é válido por <b>15 minutos</b>.<br><br>
          Assim que confirmar o seu e-mail, a sua conta será <b>ativada automaticamente</b>.<br>
          Caso não tenha solicitado este cadastro, ignore este e-mail com segurança.
        </p>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="font-size:12px;color:#888;text-align:center;">
          &copy; ${new Date().getFullYear()} Enanza IAM
        </p>
  `;

  return {
    subject: "🎉 Bem-Vindo à Enanza IAM",
    html: baseEmailLayout(innerContent),
  };
}