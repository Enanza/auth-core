// src/models/userModel.ts
import prisma from "../config/db";

export const UserModel = {
  // Criar novo usuário
  create: (data: { name: string; email: string; password: string }) => {
    return prisma.user.create({ data });
  },

  // Buscar por e-mail
  findByEmail: (email: string) => {
    return prisma.user.findUnique({ where: { email } });
  },

  // Buscar por ID
  findById: (id: number) => {
    return prisma.user.findUnique({ where: { id } });
  },

  // Verificar se email já existe
  existsByEmail: async (email: string) => {
    const user = await prisma.user.findUnique({ where: { email } });
    return !!user; // retorna true/false
  }
};