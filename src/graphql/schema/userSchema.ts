import gql from "graphql-tag";

/**
 * ==========================================================
 * 🧩 User Schema — Module
 * ----------------------------------------------------------
 * Defines user types and mutations related to user accounts.
 * ==========================================================
 */
export const userSchema = gql`
  # =============================
  # Type Definitions
  # =============================
  type User {
    id: ID!
    name: String!
    identifier: String!
    type: String!
  }

  # =============================
  # Generic Response
  # =============================
  type UserResponse {
    success: Boolean!
    message: String
    token: String
    user: User
  }

  # =============================
  # Mutations
  # =============================
  extend type Mutation {
    createUser(
      name: String!
      type: String!
      identifier: String!
      password: String!
    ): UserResponse
  }
`;
