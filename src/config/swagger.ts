import swaggerUi from "swagger-ui-express";
import fs from "fs";
import path from "path";
import os from "os";
import { Application } from "express";

/**
 * 📖 Safely loads a JSON file
 */
function loadJson(filePath: string) {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    if (!content.trim()) {
      console.warn(`⚠️ Empty file: ${filePath}`);
      return {};
    }
    return JSON.parse(content);
  } catch (err) {
    console.error(`❌ Failed to load JSON: ${filePath}`, err);
    return {};
  }
}

/**
 * 🔗 Deep merge (une GET/POST etc da mesma rota sem sobrescrever)
 */
function deepMerge(target: Record<string, any>, source: Record<string, any>) {
  for (const key of Object.keys(source)) {
    // Se é um objeto e não array → merge recursivo
    if (
      typeof source[key] === "object" &&
      source[key] !== null &&
      !Array.isArray(source[key])
    ) {
      if (!target[key]) {
        target[key] = {};
      }
      deepMerge(target[key], source[key]);
    } else {
      // Caso contrário, sobrescreve valor normal
      target[key] = source[key];
    }
  }
  return target;
}

/**
 * 🔁 Loads all JSON files recursively from a given directory
 */
function loadPathsRecursively(dirPath: string): Record<string, any> {
  const result: Record<string, any> = {};

  fs.readdirSync(dirPath).forEach((entry) => {
    const fullPath = path.join(dirPath, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      // 📂 Dive into subfolder (e.g., users/, authentication/, etc.)
      Object.assign(result, loadPathsRecursively(fullPath));
    } else if (entry.endsWith(".json")) {
      // 📄 Merge JSON route file
      //Object.assign(result, loadJson(fullPath));
      deepMerge(result, loadJson(fullPath));
    }
  });

  return result;
}

/**
 * 🌐 Detects local LAN IP automatically
 */
function getLocalIp(): string {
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

/**
 * 🚀 Setup Swagger UI
 */
export function setupSwagger(app: Application): void {
  const base = loadJson(path.resolve(__dirname, "../../docs/apiDocumentation/swagger.json"));
  const pathsDir = path.resolve(__dirname, "../../docs/apiDocumentation/paths");

  // 🔍 Loads all paths (users/, authentication/, verification/, etc.)
  const paths = loadPathsRecursively(pathsDir);
  base.paths = paths;

  // 🌍 Dynamic server URLs (localhost + LAN)
  const ip = getLocalIp();
  const port = process.env.PORT || 4000;

  base.servers = [
    /* { url: `http://localhost:${port}`, description: "Local Server" }, */
    { url: `http://${ip}:${port}`, description: "LAN Server" }
  ];

  // 🧩 Swagger UI configuration
  app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(base, {
      explorer: true,
      swaggerOptions: {
        defaultModelsExpandDepth: -1, // 🚫 Removes "Schema" tab
        displayRequestDuration: true, // ⏱ Shows request duration
      },
      customSiteTitle: "Enanza API Documentation"
    })
  );

  console.log(`📘 Swagger disponível em: http://${ip}:${port}/docs`);
}