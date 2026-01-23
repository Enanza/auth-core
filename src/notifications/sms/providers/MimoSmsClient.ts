import axios from "axios";
import logger from "../../../utils/logger";

type MimoLoginResponse = {
  token: string;
};

class MimoSmsClient {
  private token: string | null = null;
  private readonly baseUrl = "http://52.30.114.86:8080/mimosms/v1";

  private async login() {
    logger.info("[MimoSms] Autenticando na API Mimo...");

    const res = await axios.post<MimoLoginResponse>(
    `${this.baseUrl}/user/login`,
    {
        username: process.env.MIMO_USERNAME,
        password: process.env.MIMO_PASSWORD,
    }
    );

    this.token = res.data.token;

    logger.info("[MimoSms] Token obtido com sucesso");
  }

  private isAuthError(error: any): boolean {
    const status = error?.response?.status;
    const msg = error?.response?.data?.message || "";

    return (
      status === 401 ||
      status === 403 ||
      msg.toLowerCase().includes("token") ||
      msg.toLowerCase().includes("login")
    );
  }

  async sendSms(phone: string, message: string) {
    if (!this.token) {
        await this.login();
    }

    try {
        await axios.post(
        `${this.baseUrl}/message/send`,
        {
            sender: process.env.MIMO_SENDER,
            recipients: phone.replace("+", ""), // Mimo espera sem +
            text: message,
        },
        {
            params: {
            token: this.token,
            },
        }
        );
    } catch (error: any) {
        if (this.isAuthError(error)) {
        logger.warn("[MimoSms] Token inválido, reautenticando...");
        await this.login();

        // retry único
        await axios.post(
            `${this.baseUrl}/message/send`,
            {
            sender: process.env.MIMO_SENDER || "KAYELA",
            recipients: phone.replace("+", ""),
            text: message,
            },
            {
            params: {
                token: this.token,
            },
            }
        );
        } else {
        throw error;
        }
    }
    }

}

export const mimoSmsClient = new MimoSmsClient();