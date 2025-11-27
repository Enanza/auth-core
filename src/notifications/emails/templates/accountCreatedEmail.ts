import { EmailTemplate } from "../emailTypes";
import { baseEmailLayout } from "../baseEmailLayout";

/**
 * Template de e-mail para conta criada com sucesso (pós-verificação)
 * @param data_verification - Registro completo da verificação
 * @param userName - Nome do usuário (opcional, resolvido previamente)
 */
export async function accountCreatedEmail(emailPayload: any): Promise<EmailTemplate> {
  
  const { userName } = emailPayload;

  // 🧩 Nome de exibição
  const displayName = userName || userName || "Utilizador";

  const innerContent = `
    <h2 style="color:#28a745;margin-top:0;">🎉 Bem-vindo(a) à Enanza IAM!</h2>
    <p style="font-size:16px;color:#333;">
      Olá, <b>${displayName}</b> 👋
    </p>
    <p style="font-size:15px;color:#333;">
      A tua conta foi <b>criada com sucesso</b> e já está ativa.
    </p>
    <p style="font-size:15px;color:#333;">
      Agora podes aceder à plataforma Enanza IAM com segurança,
      gerir as tuas credenciais e aproveitar todos os recursos disponíveis.
    </p>
    <div style="text-align:left;margin:30px 0;">
      <a href="https://iam.enanza.ao/login" 
        style="background:#28a745;color:#fff;padding:10px 35px;text-decoration:none;border-radius:8px;font-weight:bold;font-size:15px;display:inline-block;">
        Aceder à Minha Conta
      </a>
    </div>
    <p style="font-size:12px;color:#555;text-align:justify">
      Se não reconheces esta ação, ignora este e-mail.<br>
      Caso precises de ajuda, contacta o nosso suporte em 
      <a href="mailto:suporte@enanza.ao">suporte@enanza.ao</a>.
    </p>
    <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
    <p style="font-size:12px;color:#888;text-align:center;">
      &copy; ${new Date().getFullYear()} Enanza IAM
    </p>
  `;

  return {
    subject: "🎉 Conta criada com sucesso - Enanza IAM",
    html: baseEmailLayout(innerContent),
  };
}