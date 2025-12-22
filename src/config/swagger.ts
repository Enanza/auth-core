import swaggerUi from "swagger-ui-express";
import fs from "fs";
import path from "path";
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
 * 🚀 Setup Swagger UI
 */
export function setupSwagger(app: Application): void {
  const base = loadJson(path.resolve(__dirname, "../../docs/apiDocumentation/swagger.json"));
  const pathsDir = path.resolve(__dirname, "../../docs/apiDocumentation/paths");

  // 🔍 Loads all paths (users/, authentication/, verification/, etc.)
  const paths = loadPathsRecursively(pathsDir);
  base.paths = paths;

  const port = process.env.PORT || 7000;

  const swaggerBaseUrl = process.env.SWAGGER_BASE_URL || `http://localhost:${port}`;

  base.servers = [
    {
      url: swaggerBaseUrl,
      description: "API Server",
    },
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

  console.log(`📘 Swagger disponível em: ${swaggerBaseUrl}/docs`);
}