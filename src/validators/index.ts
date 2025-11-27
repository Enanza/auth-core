// src/middlewares/index.ts

// auth Validations
export * from "./auth/authValidator";
export * from "./auth/loginValidator";

// User Validations
export * from "./newAccountValidator";

// User Settings
export * from "./settingValidators/userPreferencesValidator";

// Error Handlers
export * from "./errors/notFoundHandler";
export * from "./errors/errorHandler";

// Verification Validations
export * from "./verificationValidators/verifiyIdentityValidator";
export * from "./verificationValidators/verifiyAuthenticatorAppValidator";

// Securities Validations
export * from "./securityValidators/passwordUpdateValidator";
export * from "./securityValidators/uploadFileValidator";
export * from "./securityValidators/passwordUpdateValidator";
export * from "./securityValidators/passwordResetRequestValidator";
export * from "./securityValidators/multiFaSimpleValidator";
export * from "./securityValidators/multiFaAppValidator";
export * from "./securityValidators/multiFaAppVerifyValidator";
export * from "./securityValidators/authVerificationValidator";
export * from "./securityValidators/verificationRequestValidator";
export * from "./securityValidators/userVerificationMethodValidator";

// Middle Essenciais
export * from "./uploadMiddleware";