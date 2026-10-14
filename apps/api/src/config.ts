import { z } from "zod";
export function readConfig(env: NodeJS.ProcessEnv) {
  return z
    .object({
      PORT: z.coerce.number().int().min(1).max(65535).default(3001),
      CORS_ORIGIN: z.url().default("http://localhost:3000"),
      DATABASE_URL: z
        .url()
        .refine(
          (v) => v.startsWith("postgresql://") || v.startsWith("postgres://"),
        ),
    })
    .parse(env);
}
