/**
 * ===========================================================
 * 📁 File: src/core/validator/index.ts
 * -----------------------------------------------------------
 * Executes validation rules against provided data using the
 * custom Laravel-style validation engine with async support.
 * ===========================================================
 */
import { rules } from "./rules";
import { defaultMessages } from "./messages";

export async function validate(data: Record<string, any>, schema: Record<string, string>) {
  const errors: { field: string; key: string; message: string }[] = [];

  for (const [field, ruleString] of Object.entries(schema)) {
    const value = data[field];
    const ruleList = ruleString.split("|");

    for (const ruleExpression of ruleList) {
      // ⚙️ Split only the first ":" into ruleName, keep the rest intact
      const [ruleName, ...paramParts] = ruleExpression.split(":");
      const param = paramParts.join(":"); // supports ":" inside param

      const ruleFn = (rules as any)[ruleName];
      if (!ruleFn) continue;

      console.log("🧩 Checking rule:", ruleName, "→", param || "(no param)");

      // ⚡ Supports both sync and async validation rules
      const result = await ruleFn(value, param, data, field);

      if (result === "__ignore__") {
          // Ignora TODAS as restantes regras deste campo
          break; // sai do "for" das regras
      }

      if (result !== true) {
        // 🧩 Case 1: the rule returned an object → use its key/message directly
        if (typeof result === "object" && result !== null) {
          const key = result.key || `${field}_${ruleName}`;
          const message = result.message || `The ${field} is invalid.`;
          errors.push({ field, key, message });
          return errors;
        }

        // 🧩 Case 2: the rule returned a string → fallback to defaultMessages
        const key = `${field}_${ruleName}`;
        const messageTemplate = (defaultMessages as any)[ruleName] || result;
        const message = String(messageTemplate)
          .replace(":field", field)
          .replace(":param", param || "");

        errors.push({ field, key, message });
        return errors; // 🛑 Stop on first error (Laravel-like)
      }
    }
  }

  return errors; // ✅ No validation errors
}