// src/server.ts
import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { bootstrap } from "./bootstrap";

const PORT = Number(process.env.PORT) || 7000;

async function startServer() {
  try {
    await bootstrap();

    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Server failed to start", error);
    process.exit(1);
  }
}

startServer();