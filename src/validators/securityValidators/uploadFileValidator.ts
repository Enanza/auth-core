/**
 * ===========================================================
 * 📁 File: src/validators/securityValidators/uploadFileValidator.ts
 * -----------------------------------------------------------
 * Validates uploaded image file using Laravel-style rules.
 * ===========================================================
*/
import { validate } from "../../core/validatorService";

/**
 * ✅ Validates file upload
 * - Checks if a file was uploaded (req.file)
 * - Ensures it’s an image (png, jpg, jpeg)
 * - Limits file size to 2MB
*/
export const uploadFileValidator = async (req: any, res: any, next: any) => {
  const file = req.file;

  /**
   * 💡 Aqui podes mudar a regra facilmente:
   *  - "required|image|max_size:2048"
   *  - "required|image:png|max_size:2048"
   *  - "required|document:pdf|max_size:4096"
  */
  const schema = {
    image: "required|image:png,jpeg,jpg|max_size:2048",
  };

  // 🔁 Constrói um objeto “fake” com as infos do arquivo para o validador
  const data = {
    image: file
      ? { mimetype: file.mimetype, size: file.size }
      : null,
  };

  const errors = await validate(data, schema);

  if (errors.length > 0) {
    return res.status(422).json(errors);
  }

  next();
};