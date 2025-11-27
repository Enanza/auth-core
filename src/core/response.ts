/**
 * 🧩 Unified response handler for REST and GraphQL.
 * Automatically formats responses based on context.
 */
export class AppResponse {
  static success(ctx: any, data: any = {}, status = 200) {
    if (ctx?.res) {
      // REST (Express)
      return ctx.res.status(status).json({ success: true, ...data });
    }
    // GraphQL
    return { success: true, ...data };
  }

  static error(ctx: any, message: string, status = 400) {
    if (ctx?.res) {
      // REST
      return ctx.res.status(status).json({ success: false, message });
    }
    // GraphQL
    return { success: false, message };
  }
}