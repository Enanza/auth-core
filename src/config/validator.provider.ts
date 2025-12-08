import prisma from "./db"; // já existe na tua app
import { setDatabaseProvider } from "@manuel/validator-core/dist/core/provider/database";

export function registerValidatorDatabase() {
    console.log("🔌 Registering Prisma as validator DB provider...");

    setDatabaseProvider({
        async findFirst(table, where) {
            console.log("📡 Provider DB lookup:", table, where);
            const model = (prisma as any)[table];
            if (!model) throw new Error(`Table '${table}' not found in Prisma`);
            return model.findFirst({ where });
        }
    });
}