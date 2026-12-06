import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2'
import mysql, { type Pool, type PoolOptions } from 'mysql2/promise'
import * as schema from '../db/schema'
import { AppError } from '../utils/appError'
import { env } from './env'

export type MorphiqDatabase = MySql2Database<typeof schema>

const PLACEHOLDER_VALUES = new Set([
  'your_tidb_host',
  'your_tidb_user',
  'your_tidb_password',
  'your_tidb_database',
  'username',
  'password',
])

function isNonPlaceholder(value: string | undefined): value is string {
  if (!value) return false
  const trimmed = value.trim()
  if (!trimmed) return false
  return !PLACEHOLDER_VALUES.has(trimmed.toLowerCase())
}

export interface DatabaseConfigSummary {
  configured: boolean
  host: string | null
  database: string | null
  sslEnabled: boolean
  reason?: string
}

export function inspectDatabaseConfig(
  overrideEnv?: Partial<typeof env>,
): DatabaseConfigSummary {
  const cfg = { ...env, ...overrideEnv }

  if (cfg.DATABASE_URL) {
    try {
      const parsed = new URL(cfg.DATABASE_URL)
      if (parsed.protocol !== 'mysql:') {
        return {
          configured: false,
          host: null,
          database: null,
          sslEnabled: true,
          reason: 'DATABASE_URL must use the mysql:// protocol.',
        }
      }
      const dbName = parsed.pathname.replace(/^\//, '')
      const isPlaceholderHost =
        PLACEHOLDER_VALUES.has(parsed.hostname.toLowerCase()) ||
        parsed.hostname === 'host'
      const isPlaceholderUser = PLACEHOLDER_VALUES.has(
        parsed.username.toLowerCase(),
      )

      if (!parsed.hostname || !dbName || isPlaceholderHost || isPlaceholderUser) {
        return {
          configured: false,
          host: null,
          database: null,
          sslEnabled: true,
          reason: 'DATABASE_URL contains placeholder or incomplete credentials.',
        }
      }

      return {
        configured: true,
        host: parsed.hostname,
        database: dbName,
        sslEnabled: true,
      }
    } catch {
      return {
        configured: false,
        host: null,
        database: null,
        sslEnabled: true,
        reason: 'DATABASE_URL is not a valid URL.',
      }
    }
  }

  if (
    isNonPlaceholder(cfg.TIDB_HOST) &&
    isNonPlaceholder(cfg.TIDB_USER) &&
    isNonPlaceholder(cfg.TIDB_DATABASE)
  ) {
    return {
      configured: true,
      host: cfg.TIDB_HOST,
      database: cfg.TIDB_DATABASE,
      sslEnabled: true,
    }
  }

  return {
    configured: false,
    host: null,
    database: null,
    sslEnabled: true,
    reason: 'TiDB Cloud database credentials are not configured.',
  }
}

export function buildPoolOptions(
  overrideEnv?: Partial<typeof env>,
): PoolOptions {
  const cfg = { ...env, ...overrideEnv }
  const summary = inspectDatabaseConfig(cfg)
  if (!summary.configured) {
    throw new AppError(
      503,
      summary.reason ?? 'TiDB Cloud database is not configured.',
    )
  }

  let host = cfg.TIDB_HOST
  let port = cfg.TIDB_PORT
  let user = cfg.TIDB_USER
  let password = cfg.TIDB_PASSWORD
  let database = cfg.TIDB_DATABASE
  let rejectUnauthorized = cfg.DB_SSL_REJECT_UNAUTHORIZED

  if (cfg.DATABASE_URL) {
    const parsed = new URL(cfg.DATABASE_URL)
    host = parsed.hostname
    port = parsed.port ? Number(parsed.port) : 4000
    user = decodeURIComponent(parsed.username)
    password = decodeURIComponent(parsed.password)
    database = parsed.pathname.replace(/^\//, '')

    const sslParam = parsed.searchParams.get('ssl')
    if (sslParam) {
      try {
        const parsedSsl = JSON.parse(sslParam) as {
          rejectUnauthorized?: boolean
        }
        if (typeof parsedSsl.rejectUnauthorized === 'boolean') {
          rejectUnauthorized = parsedSsl.rejectUnauthorized
        }
      } catch {
        // Keep configured DB_SSL_REJECT_UNAUTHORIZED when ssl query param is non-JSON (e.g., "true")
      }
    }
  }

  return {
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: cfg.DB_POOL_LIMIT,
    maxIdle: Math.min(cfg.DB_POOL_LIMIT, 5),
    idleTimeout: 60000,
    connectTimeout: cfg.DB_CONNECT_TIMEOUT_MS,
    enableKeepAlive: true,
    decimalNumbers: true,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized,
    },
  }
}

let poolInstance: Pool | null = null
let dbInstance: MorphiqDatabase | null = null

export function getPool(): Pool {
  if (!poolInstance) {
    const options = buildPoolOptions()
    poolInstance = mysql.createPool(options)
  }
  return poolInstance
}

export function getDb(): MorphiqDatabase {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema, mode: 'default' })
  }
  return dbInstance
}

export interface DatabaseHealthStatus {
  configured: boolean
  connected: boolean
  latencyMs: number | null
  error: string | null
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const summary = inspectDatabaseConfig()
  if (!summary.configured) {
    return {
      configured: false,
      connected: false,
      latencyMs: null,
      error: summary.reason ?? 'Database not configured.',
    }
  }

  const start = Date.now()
  try {
    const pool = getPool()
    await pool.query('SELECT 1')
    return {
      configured: true,
      connected: true,
      latencyMs: Date.now() - start,
      error: null,
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to connect to TiDB Cloud.'
    // Never leak credentials if an error message ever echoes connection parameters
    const sanitized = message.replace(/mysql:\/\/[^\s]+/gi, 'mysql://***')
    return {
      configured: true,
      connected: false,
      latencyMs: Date.now() - start,
      error: sanitized,
    }
  }
}

export async function closeDatabasePool(): Promise<void> {
  if (poolInstance) {
    const current = poolInstance
    poolInstance = null
    dbInstance = null
    await current.end()
  }
}
