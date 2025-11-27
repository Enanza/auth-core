// src/routes/main.ts
import express from "express";
import apiRoutes from "./index";
//import graphqlRoutes from "./graphqlRoute";

const router = express.Router();

// Rota raiz do servidor
router.get("/", (req, res) => {
  res.send("🚀 Welcome to IAM Backend Server");
});

// REST → tudo dentro de /api
router.use("/api", apiRoutes);

// GraphQL → isolado em /graphql
//router.use("/graphql", graphqlRoutes);

export default router;