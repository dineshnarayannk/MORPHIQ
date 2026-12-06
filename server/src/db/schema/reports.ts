import {
  index,
  json,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'
import type { Report } from '../../models/report'

export const reportsTable = mysqlTable(
  'reports',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    title: varchar('title', { length: 180 }).notNull(),
    description: text('description').notNull(),
    category: varchar('category', { length: 32 }).notNull(),
    generatedAt: varchar('generated_at', { length: 48 }).notNull(),
    generatedBy: varchar('generated_by', { length: 120 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(),
    format: varchar('format', { length: 16 }).notNull(),
    metricsSnapshot: json('metrics_snapshot').$type<
      Report['metricsSnapshot'] | null
    >(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('idx_reports_category').on(table.category),
    index('idx_reports_status').on(table.status),
  ],
)
