import crypto from 'node:crypto'
import { and, asc, count, desc, eq, like, or, sql, type SQL } from 'drizzle-orm'
import { getDb } from '../config/database'
import { customersTable, transactionsTable } from '../db/schema'
import type { PaginatedResult } from '../models/common'
import type {
  CreateCustomerInput,
  Customer,
  CustomerQuery,
  CustomerSegment,
  CustomerStatus,
  UpdateCustomerInput,
} from '../models/customer'
import { escapeLikePattern, mapDatabaseError } from '../utils/dbError'

export interface CustomerRepository {
  findAll(query: CustomerQuery): Promise<PaginatedResult<Customer>>
  findAllRaw(): Promise<Customer[]>
  findById(id: string): Promise<Customer | null>
  findByEmail(email: string): Promise<Customer | null>
  create(input: CreateCustomerInput): Promise<Customer>
  update(id: string, input: UpdateCustomerInput): Promise<Customer | null>
  adjustTotalSpent(id: string, delta: number): Promise<void>
  delete(
    id: string,
  ): Promise<{ deleted: Customer; removedTransactions: number } | null>
}

function mapCustomerRow(row: typeof customersTable.$inferSelect): Customer {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    location: row.location,
    customerSegment: row.customerSegment as CustomerSegment,
    status: row.status as CustomerStatus,
    totalSpent: Number(row.totalSpent),
    createdAt: row.createdAt,
  }
}

export const drizzleCustomerRepository: CustomerRepository = {
  async findAll(query) {
    try {
      const db = getDb()
      const conditions: SQL[] = []

      if (query.status) {
        conditions.push(eq(customersTable.status, query.status))
      }
      if (query.customerSegment) {
        conditions.push(eq(customersTable.customerSegment, query.customerSegment))
      }
      if (query.search) {
        const pattern = `%${escapeLikePattern(query.search)}%`
        const searchCondition = or(
          like(customersTable.name, pattern),
          like(customersTable.email, pattern),
          like(customersTable.company, pattern),
        )
        if (searchCondition) conditions.push(searchCondition)
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined

      const sortColumn = (() => {
        switch (query.sortBy) {
          case 'name':
            return customersTable.name
          case 'company':
            return customersTable.company
          case 'totalSpent':
            return customersTable.totalSpent
          case 'createdAt':
          default:
            return customersTable.createdAt
        }
      })()

      const orderExpr =
        query.sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn)

      const [[countRow], rows] = await Promise.all([
        db.select({ value: count() }).from(customersTable).where(whereClause),
        db
          .select()
          .from(customersTable)
          .where(whereClause)
          .orderBy(orderExpr, desc(customersTable.id))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ])

      const total = Number(countRow?.value ?? 0)
      const totalPages = Math.max(1, Math.ceil(total / query.limit))

      return {
        items: rows.map(mapCustomerRow),
        pagination: {
          page: Math.min(query.page, totalPages),
          limit: query.limit,
          total,
          totalPages,
        },
      }
    } catch (error) {
      mapDatabaseError(error, 'Failed to query customers.')
    }
  },

  async findAllRaw() {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(customersTable)
        .orderBy(desc(customersTable.createdAt))
      return rows.map(mapCustomerRow)
    } catch (error) {
      mapDatabaseError(error, 'Failed to load customers.')
    }
  },

  async findById(id) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(customersTable)
        .where(eq(customersTable.id, id))
        .limit(1)
      return rows[0] ? mapCustomerRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to retrieve customer.')
    }
  },

  async findByEmail(email) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(customersTable)
        .where(sql`LOWER(${customersTable.email}) = LOWER(${email})`)
        .limit(1)
      return rows[0] ? mapCustomerRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to look up customer email.')
    }
  },

  async create(input) {
    try {
      const db = getDb()
      const id = `cust-${crypto.randomUUID().slice(0, 8)}`
      const createdAt = new Date().toISOString().slice(0, 10)

      await db.insert(customersTable).values({
        id,
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        location: input.location,
        customerSegment: input.customerSegment,
        status: input.status ?? 'Active',
        totalSpent: '0.00',
        createdAt,
      })

      const created = await this.findById(id)
      if (!created) {
        throw new Error('Customer insert did not persist')
      }
      return created
    } catch (error) {
      mapDatabaseError(error, 'Failed to create customer.')
    }
  },

  async update(id, input) {
    try {
      const db = getDb()
      return await db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(customersTable)
          .where(eq(customersTable.id, id))
          .limit(1)

        if (!existing) return null

        await tx
          .update(customersTable)
          .set({
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.company !== undefined ? { company: input.company } : {}),
            ...(input.location !== undefined ? { location: input.location } : {}),
            ...(input.customerSegment !== undefined
              ? { customerSegment: input.customerSegment }
              : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
          })
          .where(eq(customersTable.id, id))

        if (input.name && input.name !== existing.name) {
          await tx
            .update(transactionsTable)
            .set({ customerName: input.name })
            .where(eq(transactionsTable.customerId, id))
        }

        const [updated] = await tx
          .select()
          .from(customersTable)
          .where(eq(customersTable.id, id))
          .limit(1)

        return updated ? mapCustomerRow(updated) : null
      })
    } catch (error) {
      mapDatabaseError(error, 'Failed to update customer.')
    }
  },

  async adjustTotalSpent(id, delta) {
    try {
      const db = getDb()
      await db
        .update(customersTable)
        .set({
          totalSpent: sql`GREATEST(0, ${customersTable.totalSpent} + ${delta})`,
        })
        .where(eq(customersTable.id, id))
    } catch (error) {
      mapDatabaseError(error, 'Failed to update customer spending total.')
    }
  },

  async delete(id) {
    try {
      const db = getDb()
      return await db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(customersTable)
          .where(eq(customersTable.id, id))
          .limit(1)

        if (!existing) return null

        const [countRow] = await tx
          .select({ value: count() })
          .from(transactionsTable)
          .where(eq(transactionsTable.customerId, id))

        const removedTransactions = Number(countRow?.value ?? 0)

        await tx
          .delete(transactionsTable)
          .where(eq(transactionsTable.customerId, id))
        await tx.delete(customersTable).where(eq(customersTable.id, id))

        return {
          deleted: mapCustomerRow(existing),
          removedTransactions,
        }
      })
    } catch (error) {
      mapDatabaseError(error, 'Failed to delete customer.')
    }
  },
}
