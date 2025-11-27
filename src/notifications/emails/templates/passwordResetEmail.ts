import { EmailTemplate } from "../emailTypes";
import { baseEmailLayout } from "../baseEmailLayout";

export async function passwordResetEmail(data_verification: any, userName?: string): Promise<EmailTemplate> {
  const { value, code, operation, data } = data_verification;

  // 🔍 Deriva o nome do usuário (se não estiver no body, usa o prefixo do email)
  const name =
    userName ||
    value.split("@")[0].charAt(0).toUpperCase() + value.split("@")[0].slice(1);

  return {
    subject: "🔑 Redefinição de senha - Enanza IAM",
    html: `
    <div style="font-family:'Segoe UI',sans-serif;background-color:#f9fafb;padding:40px;">
      <div style="max-width:600px;margin:auto;background:#fff;border-radius:12px;padding:30px;box-shadow:0 2px 6px rgba(0,0,0,0.05);">
        <h2 style="color:#dc3545;">Redefinição de senha</h2>
        <p style="font-size:16px;color:#333;">Olá, <b>${userName}</b> 👋</p>
        <p style="font-size:15px;color:#333;">
          Recebemos uma solicitação para redefinir a sua senha no <b>Enanza IAM</b>.
        </p>
        <div style="text-align:center;margin:30px 0;">
          <div style="display:inline-block;background:#dc3545;color:#fff;font-size:24px;font-weight:bold;padding:15px 40px;border-radius:8px;letter-spacing:4px;">
            ${code}
          </div>
        </div>
        <p style="font-size:14px;color:#555;">
          Este código é válido por <b>15 minutos</b>.  
          Caso não tenha solicitado esta alteração, ignore este e-mail com segurança.
        </p>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="font-size:12px;color:#888;text-align:center;">
          Operação: <b>${operation}</b><br>
          &copy; ${new Date().getFullYear()} Enanza IAM
        </p>
      </div>
    </div>
    `,
  };
}