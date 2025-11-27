import { Request, Response, NextFunction } from "express";

/**
 * 🧱 Middleware to safely handle invalid JSON bodies.
 * If the body cannot be parsed, it returns a clean 422 JSON response
 * instead of throwing a raw SyntaxError.
 */
export function safeJsonParser(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      message: "Invalid or missing request body. Expected JSON object.",
    });
  }
  next();
}