import "server-only";

import { z } from "zod";

// App settings, validated on first import, so a bad or missing value fails fast with its name
// instead of breaking a request later. DATABASE_URL stays in src/db/index.ts, so scripts
// (seed, drizzle-kit) run without the auth variables.

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Public origin of the app, no trailing slash. Google redirects back to APP_URL/api/auth/google/callback.
  APP_URL: z.url({ protocol: /^https?$/ }).transform((url) => url.replace(/\/$/, "")),

  // Google Cloud console -> APIs & Services -> Credentials -> OAuth client (Web application)
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),

  // Signs access tokens. Generate with: openssl rand -base64 48
  AUTH_SECRET: z.string().min(32, "must be at least 32 characters (use a long random value)"),

  // console.anthropic.com -> API keys. Used by the chat route (src/features/ai).
  ANTHROPIC_API_KEY: z.string().min(1),

  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // names and reasons only, never values
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${problems}\nSee .env.example for the full list.`);
  }
  return result.data;
}

export const env = loadEnv(process.env);

export const isProduction = env.NODE_ENV === "production";
