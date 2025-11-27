/**
 * 🧱 Base HTML layout para e-mails Enanza IAM
 * --------------------------------------------------
 * Este layout define:
 *  - Centralização correta (desktop e mobile)
 *  - Responsividade (max-width: 500px, 95% mobile)
 *  - Padding e estilo visual consistente
 *  - CSS inline e media query compatíveis com Gmail/Outlook
 *
 * Uso:
 *   import { baseEmailLayout } from "./baseEmailLayout";
 *   const html = baseEmailLayout(`
 *     <h2>Olá, ${userName} 👋</h2>
 *     <p>Bem-vindo(a) à plataforma Enanza IAM!</p>
 *   `);
 */
export function baseEmailLayout(innerContent: string): string {
  return `
  <div style="font-family:'Segoe UI',sans-serif;background-color:#f9fafb;padding:20px 10px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td align="center">
          <table role="presentation" class="email-body"
            style="
              background:#fff;
              border-radius:12px;
              padding:25px;
              box-shadow:0 2px 6px rgba(0,0,0,0.05);
              width:500px;
              max-width:95%;
            "
            cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="text-align:left;">
                ${innerContent}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>

  <style>
    @media only screen and (max-width: 400px) {
      .email-body {
        width: 100% !important;
        max-width: 100% !important;
        border-radius: 0 !important; /* aproveita a tela toda */
        padding: 15px !important;
      }
      body, table, td {
        margin: 0 !important;
        padding: 0 !important;
      }
    }
  </style>
  `;
}