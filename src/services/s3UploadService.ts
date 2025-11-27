import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../config/s3Client";
import crypto from "crypto";
import path from "path";

export class S3UploadService {
  /**
   * Upload genérico de arquivos do usuário
   * @param file Arquivo recebido via multer
   * @param userId ID do usuário autenticado
   * @param folder Subpasta opcional (ex: "profile_image", "attachments")
   * @returns Nome do arquivo salvo
   */
  static async uploadUserFile(
    file: Express.Multer.File,
    userId: number,
    folder: string = "profile_image" // valor padrão
  ): Promise<string> {
    if (!file) throw new Error("Nenhum arquivo enviado");

    const fileExt = path.extname(file.originalname);
    const fileName = crypto.randomUUID() + fileExt;

    // 🧭 Caminho dinâmico
    const key = `users/${userId}/${folder}/${fileName}`;

    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await s3Client.send(command);

    return fileName;
  }

  /**
   * 🧹 Remove um arquivo do bucket
   * @param key Caminho completo dentro do bucket
   * @returns true se o arquivo foi removido, false se falhar
   */
  static async deleteFile(key: string): Promise<boolean> {
    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
        })
      );
      return true;
    } catch (error) {
      console.warn("⚠️ Falha ao remover arquivo:", error);
      return false;
    }
  }

  /**
   * 🔗 Gera uma URL temporária para acesso ao arquivo
   * @param key Caminho completo dentro do bucket
   * @param expiresIn Tempo de expiração em segundos (default: 300s = 5 minutos)
   * @returns URL temporária ou null se falhar
   */
  static async getTemporaryUrl(
    key: string,
    expiresIn: number = 300
  ): Promise<string | null> {
    if (!key) return null;

    try {
      const url = await getSignedUrl(
        s3Client,
        new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
        }),
        { expiresIn }
      );
      return url;
    } catch (error) {
      console.warn(`⚠️ Falha ao gerar URL temporária para: ${key}`);
      console.warn(error);
      return null;
    }
  }
}