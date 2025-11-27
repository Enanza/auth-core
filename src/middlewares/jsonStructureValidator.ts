/**
 * ===========================================================
 * 📁 File: src/middlewares/jsonStructureValidator.ts
 * -----------------------------------------------------------
 * Generic middleware to validate JSON objects against a schema.
 *
 * It ensures:
 *  - No unknown fields are present
 *  - Nested fields match the allowed schema paths
 *  - Can be reused by ANY module
 *
 * Usage example:
 *   jsonStructureValidator(UserPreferencesSchemaPaths)
 *
 * ===========================================================
 */

import { Request, Response, NextFunction } from "express";

export function jsonStructureValidator(schemaPaths: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const data = req.body;

    // Empty body check
    if (!data || Object.keys(data).length === 0) {
      return res.status(422).json({
        errors: [{
          field: "body",
          key: "empty_body",
          message: "At least one field must be provided."
        }]
      });
    }

    const errors: any[] = [];

    // Recursively validate fields
    const validate = (obj: any, base = "") => {
      for (const key of Object.keys(obj)) {
        const fullPath = base ? `${base}.${key}` : key;

        if (!schemaPaths.includes(fullPath)) {
          errors.push({
            field: fullPath,
            key: "field_not_allowed",
            message: `The field '${fullPath}' is not allowed in this JSON structure.`
          });
          continue;
        }

        if (typeof obj[key] === "object" && obj[key] !== null) {
          validate(obj[key], fullPath);
        }
      }
    };

    validate(data);

    if (errors.length > 0) {
      return res.status(422).json({ errors });
    }

    next();
  };
}