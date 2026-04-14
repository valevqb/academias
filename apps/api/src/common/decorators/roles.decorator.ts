import type { UserRole } from "@gym-platform/types";
import { SetMetadata } from "@nestjs/common";

import { ROLES_KEY } from "../constants/metadata-keys";

/** Restringe el endpoint a uno o más roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
