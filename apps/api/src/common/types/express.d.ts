import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../interfaces/authenticated-request.interface";

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- extensión de User de Passport
    interface User extends IAuthenticatedRequestUser {}

    interface Request {
      tenantContext?: ITenantContext;
    }
  }
}

export {};
