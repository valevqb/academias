import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(8, "JWT_SECRET must be at least 8 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(8, "JWT_REFRESH_SECRET must be at least 8 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
});

export type IValidatedEnv = z.infer<typeof envSchema>;

/**
 * Valida variables de entorno al arrancar (Zod).
 * ConfigModule invoca esto con el objeto de configuración cargado.
 */
export function validateEnv(config: Record<string, unknown>): IValidatedEnv {
  return envSchema.parse(config);
}
