import { store as userStoreController } from "../../controllers/userController";
import { AppResponse } from "../../core/response";

/**
 * GraphQL Resolver
 * Calls the same controller logic used by REST
 */
export const userResolvers = {
  Mutation: {
    async createUser(_: any, args: any, context: any) {
      try {
        // Cria um mock de req/res compatível com Express
        const mockReq: any = { body: args };
        const mockRes: any = {
          statusCode: 200,
          data: null,
          status(code: number) {
            this.statusCode = code;
            return this;
          },
          json(data: any) {
            this.data = data;
            return this;
          },
        };

        // 🔁 Chama o controller REST
        await userStoreController(mockReq, mockRes);

        // 🔄 Se o controller usou AppResponse, o resultado já estará padronizado
        return {
          success: mockRes.statusCode < 400,
          ...mockRes.data,
        };

      } catch (error) {
        console.error("❌ Error in createUser resolver:", error);
        return AppResponse.error(null, "Internal server error", 500);
      }
    },
  },
};