# -------------------------
# 1. Build stage
# -------------------------
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# 🟩 Gerar Prisma Client
RUN npx prisma generate

# Build do TypeScript
RUN npm run build


# -------------------------
# 2. Runtime stage
# -------------------------
FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/docs ./docs

CMD ["node", "dist/server.js"]