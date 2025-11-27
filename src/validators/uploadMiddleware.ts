import multer from "multer";

// 🔹 Armazenamento em memória (sem salvar localmente)
const storage = multer.memoryStorage();

// ✅ Exporta apenas o middleware de upload
export const upload = multer({ storage });