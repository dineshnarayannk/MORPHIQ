import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import type { RowDataPacket } from 'mysql2/promise'
import { migrate } from 'drizzle-orm/mysql2/migrator'
import {
  closeDatabasePool,
  getDb,
  getPool,
  inspectDatabaseConfig,
} from '../config/database'

interface JournalEntry {
  idx: number
  when: number
  tag: string
  breakpoints: boolean
}

interface JournalFile {
  entries: JournalEntry[]
}

const BASELINE_TABLES = [
  'adaptation_feedback',
  'customers',
  'employees',
  'reports',
  'saved_dashboards',
  'transactions',
  'workspace_preferences',
]

async function reconcilePartialBaselineMigration(
  migrationsFolder: string,
): Promise<void> {
  const journalPath = path.join(migrationsFolder, 'meta', '_journal.json')
  const journalRaw = await fs.readFile(journalPath, 'utf8')
  const journal = JSON.parse(journalRaw) as JournalFile
  const baseline = journal.entries[0]

  if (!baseline) {
    return
  }

  const pool = getPool()

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`__drizzle_migrations\` (
      \`id\` serial primary key,
      \`hash\` text not null,
      \`created_at\` bigint
    )
  `)

  const [appliedRows] = await pool.query<RowDataPacket[]>(
    'SELECT `id`, `hash`, `created_at` FROM `__drizzle_migrations` ORDER BY `created_at` DESC LIMIT 1',
  )
  const lastMigration = appliedRows[0]
  if (lastMigration && Number(lastMigration.created_at) >= baseline.when) {
    return
  }

  const [tableRows] = await pool.query<RowDataPacket[]>(
    'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE()',
  )
  const existingTables = new Set(tableRows.map((row) => String(row.TABLE_NAME)))
  const hasExistingBaselineTables = BASELINE_TABLES.some((tableName) =>
    existingTables.has(tableName),
  )

  if (!hasExistingBaselineTables) {
    return
  }

  const [indexRows] = await pool.query<RowDataPacket[]>(
    'SELECT TABLE_NAME, INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE()',
  )
  const existingIndexes = new Set(
    indexRows.map((row) => `${row.TABLE_NAME}:${row.INDEX_NAME}`),
  )

  const [fkRows] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME, CONSTRAINT_NAME
     FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE() AND CONSTRAINT_TYPE = 'FOREIGN KEY'`,
  )
  const existingForeignKeys = new Set(
    fkRows.map((row) => `${row.TABLE_NAME}:${row.CONSTRAINT_NAME}`),
  )

  const sqlPath = path.join(migrationsFolder, `${baseline.tag}.sql`)
  const sqlContent = await fs.readFile(sqlPath, 'utf8')
  const hash = crypto.createHash('sha256').update(sqlContent).digest('hex')
  const statements = sqlContent
    .split('--> statement-breakpoint')
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0)

  let executedCount = 0
  for (const statement of statements) {
    const createTableMatch = statement.match(
      /^CREATE TABLE(?: IF NOT EXISTS)? `([^`]+)`/i,
    )
    if (createTableMatch) {
      const tableName = createTableMatch[1]
      if (!existingTables.has(tableName)) {
        await pool.query(statement)
        existingTables.add(tableName)
        executedCount += 1
      }
      continue
    }

    const fkMatch = statement.match(
      /^ALTER TABLE `([^`]+)` ADD CONSTRAINT `([^`]+)` FOREIGN KEY/i,
    )
    if (fkMatch) {
      const key = `${fkMatch[1]}:${fkMatch[2]}`
      if (!existingForeignKeys.has(key)) {
        await pool.query(statement)
        existingForeignKeys.add(key)
        executedCount += 1
      }
      continue
    }

    const indexMatch = statement.match(
      /^CREATE INDEX `([^`]+)` ON `([^`]+)`/i,
    )
    if (indexMatch) {
      const key = `${indexMatch[2]}:${indexMatch[1]}`
      if (!existingIndexes.has(key)) {
        await pool.query(statement)
        existingIndexes.add(key)
        executedCount += 1
      }
      continue
    }

    await pool.query(statement)
    executedCount += 1
  }

  await pool.query(
    'INSERT INTO `__drizzle_migrations` (`hash`, `created_at`) VALUES (?, ?)',
    [hash, baseline.when],
  )
  console.log(
    `Reconciled baseline migration "${baseline.tag}" cleanly (${executedCount} missing DDL statement(s) applied; existing data preserved).`,
  )
}

async function runMigrations() {
  const summary = inspectDatabaseConfig()
  if (!summary.configured) {
    console.error('Migration aborted:', summary.reason)
    process.exitCode = 1
    return
  }

  console.log(
    `Running Drizzle migrations on TiDB database "${summary.database}" (${summary.host})...`,
  )

  try {
    const db = getDb()
    const migrationsFolder = path.resolve(__dirname, 'migrations')
    await reconcilePartialBaselineMigration(migrationsFolder)
    await migrate(db, { migrationsFolder })
    console.log('Migrations applied successfully.')
  } catch (error) {
    console.error(
      'Migration failed:',
      error instanceof Error ? error.message : 'Unknown database error',
    )
    process.exitCode = 1
  } finally {
    await closeDatabasePool()
  }
}

void runMigrations()
