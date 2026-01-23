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
      console.warn(`⚠️ Empty JSON file: ${filePath}`);
      return {};
    }

    return JSON.parse(content);
  } catch (err) {
    console.error(`❌ Failed to load JSON: ${filePath}`, err);
    return {};
  }
}

/**
 * 🔗 Deep merge (merge GET/POST under same path)
 */
function deepMerge(target: Record<string, any>, source: Record<string, any>) {
  for (const key of Object.keys(source)) {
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
      target[key] = source[key];
    }
  }

  return target;
}

/**
 * 🔁 Load all swagger path JSON files recursively
 */
function loadPathsRecursively(dirPath: string): Record<string, any> {
  const result: Record<string, any> = {};

  if (!fs.existsSync(dirPath)) {
    console.warn(`⚠️ Swagger paths directory not found: ${dirPath}`);
    return result;
  }

  fs.readdirSync(dirPath).forEach((entry) => {
    const fullPath = path.join(dirPath, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      deepMerge(result, loadPathsRecursively(fullPath));
    } else if (entry.endsWith(".json")) {
      deepMerge(result, loadJson(fullPath));
    }
  });

  return result;
}

/**
 * 🌍 Resolve Swagger base URL according to environment
 */
function resolveSwaggerBaseUrl(port: number): string {
  // 1️⃣ Explicit override (highest priority)
  if (process.env.SWAGGER_BASE_URL) {
    return process.env.SWAGGER_BASE_URL;
  }

  // 2️⃣ Environment-based fallback
  if (process.env.NODE_ENV === "production") {
    return "https://auth.enanza.ao";
  }

  // 3️⃣ Local default
  return `http://localhost:${port}`;
}

/**
 * 🚀 Setup Swagger UI (LOCAL + PRODUCTION)
 */
export function setupSwagger(app: Application): void {
  // Always resolve paths from project root
  const swaggerBasePath = path.resolve(
    process.cwd(),
    "docs/apiDocumentation"
  );

  const swaggerJsonPath = path.join(swaggerBasePath, "swagger.json");
  const pathsDir = path.join(swaggerBasePath, "paths");

  const base = loadJson(swaggerJsonPath);

  // Load all swagger paths
  base.paths = loadPathsRecursively(pathsDir);

  const port = Number(process.env.PORT) || 7000;
  const swaggerBaseUrl = resolveSwaggerBaseUrl(port);

  base.servers = [
    {
      url: swaggerBaseUrl,
      description:
        process.env.NODE_ENV === "production"
          ? "Production API Server"
          : "Local API Server",
    },
  ];

  app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(base, {
      explorer: true,
      swaggerOptions: {
        defaultModelsExpandDepth: -1,
        displayRequestDuration: true,
      },
      customSiteTitle:
        process.env.NODE_ENV === "production"
          ? "Enanza - Auth API Docs"
          : "Enanza - Auth API Docs (Local)",
    })
  );

  console.log(
    `📘 Swagger disponível em: ${swaggerBaseUrl}/docs [env=${process.env.NODE_ENV || "development"}]`
  );
}