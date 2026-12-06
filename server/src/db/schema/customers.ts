import {
  decimal,
  index,
  mysqlTable,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'

export const customersTable = mysqlTable(
  'customers',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 160 }).notNull().unique(),
    phone: varchar('phone', { length: 32 }).notNull(),
    company: varchar('company', { length: 160 }).notNull(),
    location: varchar('location', { length: 100 }).notNull(),
    customerSegment: varchar('customer_segment', { length: 32 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(),
    totalSpent: decimal('total_spent', { precision: 14, scale: 2 })
      .notNull()
      .default('0.00'),
    createdAt: varchar('created_at', { length: 32 }).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('idx_customers_status').on(table.status),
    index('idx_customers_segment').on(table.customerSegment),
    index('idx_customers_created_at').on(table.createdAt),
  ],
)
