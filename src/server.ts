import express, { Application } from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import routes from "./routes/main";
import listEndpoints from "express-list-endpoints";
import { errorHandler, notFoundHandler } from "./validators";
import { setupSwagger } from "./config/swagger";
import os from "os";
import { safeJsonParser } from "./middlewares/jsonErrorHandler";

/**
 * 🔍 Detecta IP local da máquina
 */
function getLocalIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return "127.0.0.1";
}

dotenv.config();

const app: Application = express();

// Corrige JSON.stringify globalmente para suportar BigInt
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

// ===========================================================
// 🧱 Middleware stack order
// ===========================================================

// 1️⃣ Parser de JSON (gera erro SyntaxError se JSON for inválido)
app.use(express.json());

// 2️⃣ Captura erros de JSON inválido ANTES de qualquer outra coisa
app.use(safeJsonParser);

// 3️⃣ Logs HTTP
app.use(morgan("dev"));

// 4️⃣ Swagger (documentação)
setupSwagger(app);

// 5️⃣ Rotas principais
app.use(routes);

// 6️⃣ Handler para 404 (sempre depois das rotas)
app.use(notFoundHandler);

// 7️⃣ Handler global para outros erros
app.use(errorHandler);

// ===========================================================
// 🚀 Servidor
// ===========================================================
console.log(listEndpoints(app));

const HOST = getLocalIp();
const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

app.listen(PORT, HOST, () => {
  console.log(`🚀 Server running at http://${HOST}:${PORT}`);
});