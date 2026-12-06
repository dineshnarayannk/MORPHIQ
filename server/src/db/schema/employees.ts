import {
  decimal,
  index,
  mysqlTable,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'

export const employeesTable = mysqlTable(
  'employees',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    employeeCode: varchar('employee_code', { length: 32 }).notNull().unique(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 160 }).notNull().unique(),
    department: varchar('department', { length: 64 }).notNull(),
    designation: varchar('designation', { length: 120 }).notNull(),
    salary: decimal('salary', { precision: 14, scale: 2 }).notNull(),
    joiningDate: varchar('joining_date', { length: 32 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(),
    performanceRating: decimal('performance_rating', {
      precision: 3,
      scale: 1,
    }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('idx_employees_department').on(table.department),
    index('idx_employees_status').on(table.status),
  ],
)
