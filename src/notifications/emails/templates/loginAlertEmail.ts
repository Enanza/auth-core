import { EmailTemplate } from "../emailTypes";
import { baseEmailLayout } from "../baseEmailLayout";

export function loginAlertEmail(location: string): EmailTemplate {
  return {
    subject: "Novo login detectado - Enanza IAM",
    html: `
    <div style="font-family:'Segoe UI',sans-serif;background-color:#f9fafb;padding:40px;">
      <div style="max-width:600px;margin:auto;background:#fff;border-radius:12px;padding:30px;box-shadow:0 2px 6px rgba(0,0,0,0.05);">
        <h2 style="color:#ff9800;">⚠️ Alerta de novo login</h2>
        <p style="font-size:16px;color:#333;">Detectamos um novo acesso à sua conta Enanza IAM.</p>
        <p style="font-size:15px;color:#555;">Localização aproximada: <b>${location}</b></p>
        <p style="font-size:14px;color:#555;">Se não foi você, recomendamos alterar sua senha imediatamente.</p>
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="font-size:12px;color:#888;text-align:center;">&copy; ${new Date().getFullYear()} Enanza IAM</p>
      </div>
    </div>
    `,
  };
}