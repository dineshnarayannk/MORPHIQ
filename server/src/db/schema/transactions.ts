import {
  decimal,
  index,
  mysqlTable,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'
import { customersTable } from './customers'

export const transactionsTable = mysqlTable(
  'transactions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    transactionNumber: varchar('transaction_number', { length: 32 })
      .notNull()
      .unique(),
    customerId: varchar('customer_id', { length: 64 })
      .notNull()
      .references(() => customersTable.id, { onDelete: 'cascade' }),
    customerName: varchar('customer_name', { length: 120 }).notNull(),
    amount: decimal('amount', { precision: 14, scale: 2 }).notNull(),
    paymentMethod: varchar('payment_method', { length: 32 }).notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(),
    transactionDate: varchar('transaction_date', { length: 32 }).notNull(),
    description: varchar('description', { length: 300 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('idx_transactions_customer_id').on(table.customerId),
    index('idx_transactions_status').on(table.status),
    index('idx_transactions_method').on(table.paymentMethod),
    index('idx_transactions_date').on(table.transactionDate),
  ],
)
