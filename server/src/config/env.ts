import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const booleanString = z.preprocess(
  (value) => {
    if (typeof value === 'boolean') return value
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase()
      if (normalized === 'true') return true
      if (normalized === 'false') return false
    }
    return value
  },
  z.boolean().default(true),
)

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  GEMINI_API_KEY: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  GEMINI_MODEL: z.preprocess(
    emptyToUndefined,
    z.string().trim().default('gemini-3.5-flash-lite'),
  ),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
  DATABASE_URL: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  TIDB_HOST: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  TIDB_PORT: z.coerce.number().int().positive().default(4000),
  TIDB_USER: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  TIDB_PASSWORD: z.preprocess(emptyToUndefined, z.string().optional()),
  TIDB_DATABASE: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  DB_SSL_REJECT_UNAUTHORIZED: booleanString,
  DB_POOL_LIMIT: z.coerce.number().int().min(1).max(50).default(10),
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid server environment variables:', parsed.error.flatten().fieldErrors)
  throw new Error('Server configuration validation failed.')
}

export const env = parsed.data
