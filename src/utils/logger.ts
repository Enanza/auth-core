// ===========================================================
// 📁 File: src/utils/logger.ts
// -----------------------------------------------------------
// Laravel-style logger (auto-daily file)
// ✅ Cria apenas um arquivo por dia
// ✅ Só cria quando há logs
// ✅ Funciona em todos os modos (dev/prod)
// ===========================================================
import fs from "fs";
import path from "path";
import { createLogger, format, transports } from "winston";

const { combine, timestamp, printf, colorize } = format;
const ENV = process.env.NODE_ENV || "development";
const isDev = ENV === "development";

// 📍 Caminho fixo para a pasta de logs
const rootDir = path.resolve(__dirname, "../../");
const logDir = path.join(rootDir, "storage", "logs");
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

// 📆 Nome do ficheiro do dia
const getDailyLogFilename = () => {
  const date = new Date().toISOString().split("T")[0];
  return path.join(logDir, `APP-${date}.log`);
};

// 🎨 Formato dos logs
const logFormat = printf(({ level, message, timestamp }) => {
  return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
});

// 🧩 Cria logger (sem ficheiro ainda)
const logger = createLogger({
  level: isDev ? "debug" : "warn",
  format: combine(timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), logFormat),
  transports: [
    new transports.Console({
      format: combine(colorize(), timestamp({ format: "HH:mm:ss" }), logFormat),
      silent: !isDev,
      //silent: true,
    }),
  ],
});

// Only create the file transport ONCE
let fileTransportCreated = false;

const ensureFileTransport = () => {
  if (!fileTransportCreated) {
    const todayFile = getDailyLogFilename();
    logger.add(new transports.File({
      filename: todayFile,
      maxsize: 10 * 1024 * 1024,
      tailable: true,
    }));
    fileTransportCreated = true;
  }
};

// 🪄 Envolve todos os métodos (`info`, `error`, etc.)
const levels = ["error", "warn", "info", "http", "verbose", "debug", "silly"];
for (const level of levels) {
  const original = (logger as any)[level].bind(logger);
  (logger as any)[level] = (...args: any[]) => {
    ensureFileTransport();
    return original(...args);
  };
}

// 🧹 Remove duplicados na raiz (segurança extra)
const cleanDuplicateLogs = () => {
  const rootFiles = fs.readdirSync(rootDir);
  for (const file of rootFiles) {
    if (/^APP-\d{4}-\d{2}-\d{2}/.test(file) && file.endsWith(".log")) {
      fs.unlinkSync(path.join(rootDir, file));
    }
  }
};
cleanDuplicateLogs();

export default logger;