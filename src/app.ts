// src/app.ts
import express, { Application } from "express";
import morgan from "morgan";
import routes from "./routes/main";
import listEndpoints from "express-list-endpoints";
import { errorHandler, notFoundHandler } from "./validators";
import { setupSwagger } from "./config/swagger";
import { safeJsonParser } from "./middlewares/jsonErrorHandler";

const app: Application = express();

// Corrige JSON.stringify globalmente para suportar BigInt
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

// ===========================================================
// 🧱 Middleware stack order
// ===========================================================

app.use(express.json());
app.use(safeJsonParser);
app.use(morgan("dev"));

setupSwagger(app);
app.use(routes);

app.use(notFoundHandler);
app.use(errorHandler);

// Apenas para debug (mantemos)
console.log(listEndpoints(app));

export default app;