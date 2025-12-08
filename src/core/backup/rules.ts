/**
 * ===========================================================
 * 📁 File: src/core/validator/rules.ts
 * -----------------------------------------------------------
 * 🧩 Description:
 * Contains all available validation rules used by the custom
 * Laravel-style validator. Each rule returns `true` (valid)
 * or a string message (invalid). Supports async operations.
 * ===========================================================
*/
import prisma from "../../config/db";
import { 
  validateTableName, 
  toSingular, 
  buildWhereClause, 
  validateColumn, 
  getModelEntry 
} from "./helpers/validationHelpers";

export const rules = {
    /**
     * 🟦 sometimes
     * -----------------------------------------------------------
     * Igual ao Laravel:
     * - Se o campo NÃO existir no body → regra passa automaticamente.
     * - Se o campo existir → continua a validação normal.
     *
     * Implementação integrada com o validador principal.
    */
    sometimes(value: any, _param: string, data: any, field?: string) {
        // Verifica se o campo existe no request
        const exists = Object.prototype.hasOwnProperty.call(data, field as string);

        if (!exists) {
            // Sinal especial para dizer ao validador:
            // "IGNORE todas as outras regras deste campo"
            return "__ignore__";
        }

        return true;
    },

    /**
     * ✅ Ensures the field is not empty, null, or undefined.
    */
    required(value: any, _p: string, _d: any, field?: string) {
        if (value === null || value === undefined || value === "") {
        return `The ${field} field is required.`;
        }
        return true;
    },

    /**
     * 🔢 Validates that the value has a minimum length or number.
    */
    min(value: any, p: string, _d: any, field?: string) {
        if (typeof value === "string" && value.length < Number(p)) {
            return `The ${field} must be at least ${p} characters.`;
        }
        if (typeof value === "number" && value < Number(p)) {
            return `The ${field} must be at least ${p}.`;
        }
        return true;
    },

    /**
     * 🔢 Validates that the value does not exceed the given length or number.
    */
    max(value: any, p: string, _d: any, field?: string) {
        if (typeof value === "string" && value.length > Number(p)) {
            return `The ${field} may not be greater than ${p} characters.`;
        }
        if (typeof value === "number" && value > Number(p)) {
            return `The ${field} may not be greater than ${p}.`;
        }
        return true;
    },

    /**
     * 📧 Validates if the field is a properly formatted email address.
    */
    email(value: any, _p: string, _d: any, field?: string) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(String(value ?? ""))) {
            return `The ${field} must be a valid email address.`;
        }
        return true;
    },

    /**
     * 📱 Validates if the field is a valid phone number (7–15 digits, optional +).
    */
    phone(value: any, _p: string, _d: any, field?: string) {
        const re = /^\+?\d{7,15}$/;
        if (!re.test(String(value ?? ""))) {
            return `The ${field} must be a valid phone number.`;
        }
        return true;
    },

    /**
     * 📱 Validates SMS-based phone numbers (same as phone rule)
     */
    sms(value: any, p: string, d: any, field?: string) {
    return rules.phone(value, p, d, field);
    },

    /**
     * 🔢 Ensures the field contains only numeric values.
    */
    numeric(value: any, _p: string, _d: any, field?: string) {
        if (value === "" || value === null || value === undefined || isNaN(Number(value))) {
            return `The ${field} must be numeric.`;
        }
        return true;
    },

    /**
     * ✅ Validates boolean values (true/false, "true"/"false", 1/0)
     */
    boolean(value: any, _p: string, _d: any, field?: string) {
        const valid = [true, false, "true", "false", 1, 0, "1", "0"];

        if (!valid.includes(value)) {
            return `The ${field} field must be true or false.`;
        }

        return true;
    },

    /**
     * 🧩 Ensures value is a non-empty object.
    */
    object(value: any, _param: string, _data: any, field?: string) {
        // Deve ser object (e não null nem array)
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
            return `The ${field} must be an object.`;
        }

        // Não pode ser vazio
        if (Object.keys(value).length === 0) {
            return `The ${field} object cannot be empty.`;
        }

        return true;
    },

    /**
     * 🗝️ Validates allowed keys inside the object.
     * Example: keys:email,sms
    */
    keys(value: any, param: string, _data: any, field?: string) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
            return `The ${field} must be an object.`;
        }

        const allowed = param.split(",").map((s) => s.trim());

        for (const key of Object.keys(value)) {
            if (!allowed.includes(key)) {
                return `The ${field}.${key} field is not allowed. Allowed keys: ${allowed.join(", ")}.`;
            }
        }

        return true;
    },

    /**
     * 🧬 Applies type rules to specific object keys.
     * Example: types:email:boolean,sms:boolean
    */
    types(value: any, param: string, data: any, field?: string) {
        if (typeof value !== "object" || value === null) {
            return `The ${field} must be an object.`;
        }

        const pairs = param.split(",").map((p) => p.trim());

        for (const pair of pairs) {
            const [key, ruleName] = pair.split(":").map((s) => s.trim());

            if (!key || !ruleName) {
                return `Invalid types rule syntax for ${field}. Expected: types:key:boolean,key2:string`;
            }

            // Se o campo não existir, ignoramos (igual Laravel)
            if (!(key in value)) continue;

            const ruleFn = (rules as any)[ruleName];

            if (typeof ruleFn !== "function") {
                return `Invalid validation rule '${ruleName}' used inside types:.`;
            }

            // Executa a regra normal (ex: boolean(), string(), numeric(), etc.)
            const result = ruleFn(value[key], "", data, `${field}.${key}`);

            if (result !== true) {
                // se a regra retornou string, padronizamos
                if (typeof result === "string") {
                    return result;
                }

                // se retornou objeto (como no exists/by)
                return {
                    key: result.key || `${field}.${key}_${ruleName}`,
                    message: result.message || `The ${field}.${key} is invalid.`,
                };
            }
        }

        return true;
    },

    /**
     * 🎯 Checks if the value exists within a predefined list of allowed options.
     * Example: in:email,sms,username
    */
    in(value: any, p: string, _d: any, field?: string) {
        if (!p) return true;
            const allowed = p.split(",").map((v) => v.trim().toLowerCase());
            const val = String(value ?? "").toLowerCase();
        if (!allowed.includes(val)) {
            return `The ${field} must be one of: ${allowed.join(", ")}.`;
        }
        return true;
    },

    /**
     * 🔤 Ensures the field contains only alphabetic characters and spaces.
    */
    alpha_spaces(value: any, _p: string, _d: any, field?: string) {
        const re = /^[A-Za-zÀ-ÿ\s]+$/;
            if (!re.test(String(value ?? ""))) {
                return `The ${field} may contain only letters and spaces.`;
        }
        return true;
    },

    /**
     * 🔠 Requires at least one uppercase letter in the value.
    */
    uppercase(value: any, _p: string, _d: any, field?: string) {
        if (!/[A-Z]/.test(String(value ?? ""))) {
            return `The ${field} must contain at least one uppercase letter.`;
        }
        return true;
    },

    /**
     * 🔡 Requires at least one lowercase letter in the value.
    */
    lowercase(value: any, _p: string, _d: any, field?: string) {
        if (!/[a-z]/.test(String(value ?? ""))) {
            return `The ${field} must contain at least one lowercase letter.`;
        }
        return true;
    },

    /**
     * 🔢 Requires at least one numeric digit in the value.
    */
    number(value: any, _p: string, _d: any, field?: string) {
        if (!/\d/.test(String(value ?? ""))) {
            return `The ${field} must contain at least one number.`;
        }
        return true;
    },

    /**
     * ✴️ Requires at least one special character (@$!%*?&).
    */
    symbol(value: any, _p: string, _d: any, field?: string) {
        if (!/[@$!%*?&]/.test(String(value ?? ""))) {
            return `The ${field} must contain at least one special character (@$!%*?&).`;
        }
        return true;
    },

    /**
     * 🔄 Dynamically applies another validation rule defined by another field.
     * Example:
     *   "by:type" → if type = "email", apply the "email" rule to this field.
     *   Works with any reference field, not only "type".
     */
    by(value: any, param: string, data: any, field?: string) {
        const refField = param; // e.g. "type", "mode", etc.
        const ruleName = String(data?.[refField] ?? "").trim().toLowerCase(); // e.g. "email" | "sms"

        if (!ruleName) {
            return {
            key: `${field}_by_missing_ref`,
            message: `The ${refField} field is required to validate ${field}.`,
            };
        }

        const target = (rules as any)[ruleName];
        if (typeof target !== "function") {
            return {
            key: `${field}_by_invalid_rule`,
            message: `The ${refField} value '${ruleName}' is not a supported validation rule for ${field}.`,
            };
        }

        // 🔍 Execute the target rule (email, sms, etc.)
        const result = target(value, "", data, field);

        // 🧱 Standardize result with contextual key name
        if (result !== true) {
            // 🔹 Se a sub-regra retornar string → encapsula num objeto padronizado
            const message =
            typeof result === "string"
                ? result
                : (result as any).message || `The ${field} format is invalid based on its ${refField}.`;

            return {
            key: `${field}_by_${ruleName}`,
            message,
            };
        }

        return true;
    },

    /**
     * 🧩 Ensures the value is unique in the specified database table and column.
     * Example:
     *   "unique:users,email"           → must not exist in users.email
     *   "unique:users,email,except:5"  → same, but ignores record with id=5
     */
    async unique(value: any, param: string, _data: any, field?: string) {
    if (!param) {
        return `Invalid unique rule syntax. Expected "unique:table,column"`;
    }

    const [table, column, exceptPart] = param.split(",");
    if (!table || !column) {
        return `Invalid unique rule format. Use "unique:table,column" or "unique:table,column,except:id".`;
    }

    const val = String(value ?? "").trim();
    if (!val) {
        return `The ${field} value cannot be empty for uniqueness check.`;
    }

    // ⚙️ Parse optional "except:id" for update cases
    let exceptId: number | null = null;
    if (exceptPart && exceptPart.startsWith("except:")) {
        const idStr = exceptPart.replace("except:", "");
        if (idStr && !isNaN(Number(idStr))) {
        exceptId = Number(idStr);
        }
    }

    try {
        const model = (prisma as any)[table];
        if (!model) {
        return `Invalid table name: ${table}`;
        }

        const existing = await model.findFirst({
        where: {
            [column]: val,
            ...(exceptId ? { id: { not: exceptId } } : {}),
        },
        });

        if (existing) {
        return `The ${field} has already been taken.`;
        }

        return true;
    } catch (err: any) {
        console.error("❌ Unique rule error:", err.message);
        return `Validation error checking uniqueness for ${field}.`;
    }
    },

    /**
     * 🔎 Flexible "exists" rule
     * ✅ Any number of conditions (status, expiresAt, user_id, etc.)
     * ✅ Automatically validates enums and builds WHERE dynamically
    */
    async exists(value: any, param: string, _data: any, field?: string) {
        console.log("🧩 [exists] Flexible rule invoked with param:", param);

        const parts = param.split(",").map((v) => v.trim());
        const [rawTable, column, ...conditions] = parts;

        // ✅ Validate table
        const tableCheck = validateTableName(rawTable);
        if (tableCheck !== true) return tableCheck;

        // ✅ Get model entry from Prisma metadata
        const modelEntry = getModelEntry(prisma, rawTable);
        if (!modelEntry) return `Invalid table name '${rawTable}'.`;

        // ✅ Validate column
        const columnCheck = validateColumn(modelEntry, column);
        if (columnCheck !== true) return columnCheck;

        // ✅ Get Prisma model instance
        const model = (prisma as any)[toSingular(rawTable)];
        if (!model) return `Model not found for '${rawTable}'`;

        // 🧱 Build WHERE dynamically (with enum + expiresAt support)
        const where = await buildWhereClause(prisma, modelEntry, column, value, conditions);
        if (typeof where === "string") return where; // Caso tenha retornado erro de enum

        console.log("🔍 [exists] WHERE →", where);

        // 🔎 Query
        const record = await model.findFirst({
        where,
        orderBy: { createdAt: "desc" },
        });

        if (!record) {
        console.warn("⚠️ [exists] Record not found:", where);
        return `There is no verification found for this ${field}.`;
        }

        console.log("✅ [exists] Record found:", record.id || "(no id)");
        return true;
    },

    /**
     * 🖼️ Validates if a field represents a valid image upload.
     * Supports optional parameter with allowed extensions.
     * Example:
     *   - "image" → default (png, jpg, jpeg)
     *   - "image:png" → only PNG allowed
     *   - "image:jpg,jpeg" → only JPG/JPEG allowed
    */
    image(value: any, param: string, _d: any, field?: string) {
    if (!value) return `The ${field} is required.`;

    const mimetype = value.mimetype || "";
    const defaultAllowed = ["image/png", "image/jpg", "image/jpeg"];

    // 🎯 Se o dev especificar "image:png,jpg", converte para mimetypes válidos
    let allowed: string[] = defaultAllowed;
    if (param) {
        const extensions = param.split(",").map((ext) => ext.trim().toLowerCase());
        allowed = extensions.map((ext) => `image/${ext}`);
    }

    if (!allowed.includes(mimetype)) {
        const formats = allowed.map((m) => m.replace("image/", "")).join(", ");
        return `The ${field} must be an image of type: ${formats}.`;
    }

    return true;
    },

    /**
     * 📄 Validates if a field represents a valid document upload.
     * Example:
     *   - "document" → default: pdf, doc, docx, xls, xlsx
     *   - "document:pdf" → only PDFs
     *   - "document:pdf,docx" → custom list
     */
    document(value: any, param: string, _d: any, field?: string) {
    if (!value) return `The ${field} is required.`;

    const mimetype = value.mimetype || "";
    const defaultAllowed = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    // 🎯 Personaliza se o dev indicar tipos específicos
    let allowed: string[] = defaultAllowed;
    if (param) {
        const extensions = param.split(",").map((ext) => ext.trim().toLowerCase());
        const map: Record<string, string> = {
        pdf: "application/pdf",
        doc: "application/msword",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        xls: "application/vnd.ms-excel",
        xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        };
        allowed = extensions.map((ext) => map[ext] || ext);
    }

    if (!allowed.includes(mimetype)) {
        const formats = allowed
        .map((m) =>
            m.includes("/") ? m.split("/")[1].toUpperCase() : m.toUpperCase()
        )
        .join(", ");
        return `The ${field} must be a valid document of type: ${formats}.`;
    }

    return true;
    },

    /**
     * 📏 Validates maximum file size (in KB).
     * Example: "max_size:2048" → 2MB
     */
    max_size(value: any, param: string, _d: any, field?: string) {
        if (!value || !value.size) return true;

        const maxKB = Number(param);
        const fileKB = value.size / 1024;

        if (fileKB > maxKB) {
            return `The ${field} must not exceed ${maxKB / 1024} MB.`;
        }

        return true;
    },

};