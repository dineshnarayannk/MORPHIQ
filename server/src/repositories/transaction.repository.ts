import crypto from 'node:crypto'
import { and, asc, count, desc, eq, gte, like, lte, or, sql, type SQL } from 'drizzle-orm'
import { getDb } from '../config/database'
import { customersTable, transactionsTable } from '../db/schema'
import type { PaginatedResult } from '../models/common'
import type {
  CreateTransactionInput,
  PaymentMethod,
  Transaction,
  TransactionQuery,
  TransactionStatus,
  UpdateTransactionInput,
} from '../models/transaction'
import { AppError } from '../utils/appError'
import { escapeLikePattern, mapDatabaseError } from '../utils/dbError'

export interface TransactionRepository {
  findAll(query: TransactionQuery): Promise<PaginatedResult<Transaction>>
  findAllRaw(): Promise<Transaction[]>
  findById(id: string): Promise<Transaction | null>
  create(
    input: CreateTransactionInput & { customerName: string },
  ): Promise<Transaction>
  createAtomic(
    input: CreateTransactionInput,
  ): Promise<Transaction>
  update(id: string, input: UpdateTransactionInput): Promise<Transaction | null>
  updateAtomic(
    id: string,
    input: UpdateTransactionInput,
    allowedTransitions: Record<TransactionStatus, TransactionStatus[]>,
  ): Promise<Transaction>
}

function mapTransactionRow(
  row: typeof transactionsTable.$inferSelect,
): Transaction {
  return {
    id: row.id,
    transactionNumber: row.transactionNumber,
    customerId: row.customerId,
    customerName: row.customerName,
    amount: Number(row.amount),
    paymentMethod: row.paymentMethod as PaymentMethod,
    category: row.category,
    status: row.status as TransactionStatus,
    transactionDate: row.transactionDate,
    description: row.description,
  }
}

export const drizzleTransactionRepository: TransactionRepository = {
  async findAll(query) {
    try {
      const db = getDb()
      const conditions: SQL[] = []

      if (query.status) {
        conditions.push(eq(transactionsTable.status, query.status))
      }
      if (query.paymentMethod) {
        conditions.push(eq(transactionsTable.paymentMethod, query.paymentMethod))
      }
      if (query.category) {
        conditions.push(
          like(
            transactionsTable.category,
            `%${escapeLikePattern(query.category)}%`,
          ),
        )
      }
      if (query.startDate) {
        conditions.push(gte(transactionsTable.transactionDate, query.startDate))
      }
      if (query.endDate) {
        conditions.push(lte(transactionsTable.transactionDate, query.endDate))
      }
      if (query.search) {
        const pattern = `%${escapeLikePattern(query.search)}%`
        const searchCondition = or(
          like(transactionsTable.transactionNumber, pattern),
          like(transactionsTable.customerName, pattern),
          like(transactionsTable.description, pattern),
        )
        if (searchCondition) conditions.push(searchCondition)
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined

      const sortColumn = (() => {
        switch (query.sortBy) {
          case 'amount':
            return transactionsTable.amount
          case 'transactionNumber':
            return transactionsTable.transactionNumber
          case 'customerName':
            return transactionsTable.customerName
          case 'transactionDate':
          default:
            return transactionsTable.transactionDate
        }
      })()

      const orderExpr =
        query.sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn)

      const [[countRow], rows] = await Promise.all([
        db.select({ value: count() }).from(transactionsTable).where(whereClause),
        db
          .select()
          .from(transactionsTable)
          .where(whereClause)
          .orderBy(orderExpr, desc(transactionsTable.id))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ])

      const total = Number(countRow?.value ?? 0)
      const totalPages = Math.max(1, Math.ceil(total / query.limit))

      return {
        items: rows.map(mapTransactionRow),
        pagination: {
          page: Math.min(query.page, totalPages),
          limit: query.limit,
          total,
          totalPages,
        },
      }
    } catch (error) {
      mapDatabaseError(error, 'Failed to query transactions.')
    }
  },

  async findAllRaw() {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(transactionsTable)
        .orderBy(desc(transactionsTable.transactionDate))
      return rows.map(mapTransactionRow)
    } catch (error) {
      mapDatabaseError(error, 'Failed to load transactions.')
    }
  },

  async findById(id) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(transactionsTable)
        .where(eq(transactionsTable.id, id))
        .limit(1)
      return rows[0] ? mapTransactionRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to retrieve transaction.')
    }
  },

  async create(input) {
    return this.createAtomic(input)
  },

  async createAtomic(input) {
    try {
      const db = getDb()
      return await db.transaction(async (tx) => {
        const [customer] = await tx
          .select()
          .from(customersTable)
          .where(eq(customersTable.id, input.customerId))
          .limit(1)

        if (!customer) {
          throw new AppError(404, 'Referenced customer not found')
        }

        const id = `txn-${crypto.randomUUID().slice(0, 8)}`
        const transactionNumber = `TXN-${Math.floor(5000 + Math.random() * 90000)}`
        const status = input.status ?? 'Pending'
        const transactionDate =
          input.transactionDate ?? new Date().toISOString().slice(0, 10)

        await tx.insert(transactionsTable).values({
          id,
          transactionNumber,
          customerId: customer.id,
          customerName: customer.name,
          amount: input.amount.toFixed(2),
          paymentMethod: input.paymentMethod,
          category: input.category,
          status,
          transactionDate,
          description: input.description,
        })

        if (status === 'Completed') {
          await tx
            .update(customersTable)
            .set({
              totalSpent: sql`GREATEST(0, ${customersTable.totalSpent} + ${input.amount})`,
            })
            .where(eq(customersTable.id, customer.id))
        }

        const [created] = await tx
          .select()
          .from(transactionsTable)
          .where(eq(transactionsTable.id, id))
          .limit(1)

        if (!created) {
          throw new Error('Transaction insert did not persist')
        }
        return mapTransactionRow(created)
      })
    } catch (error) {
      mapDatabaseError(error, 'Failed to record transaction.')
    }
  },

  async update(id, input) {
    try {
      const db = getDb()
      await db
        .update(transactionsTable)
        .set({
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.paymentMethod !== undefined
            ? { paymentMethod: input.paymentMethod }
            : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.amount !== undefined
            ? { amount: input.amount.toFixed(2) }
            : {}),
          ...(input.transactionDate !== undefined
            ? { transactionDate: input.transactionDate }
            : {}),
        })
        .where(eq(transactionsTable.id, id))

      return this.findById(id)
    } catch (error) {
      mapDatabaseError(error, 'Failed to update transaction.')
    }
  },

  async updateAtomic(id, input, allowedTransitions) {
    try {
      const db = getDb()
      return await db.transaction(async (tx) => {
        const [existingRow] = await tx
          .select()
          .from(transactionsTable)
          .where(eq(transactionsTable.id, id))
          .limit(1)

        if (!existingRow) {
          throw new AppError(404, 'Transaction not found')
        }

        const existing = mapTransactionRow(existingRow)

        if (existing.status === 'Refunded') {
          throw new AppError(
            400,
            'Refunded transactions are finalized and cannot be modified',
          )
        }

        if (existing.status === 'Completed') {
          const touchesFinancialFields =
            (input.amount !== undefined && input.amount !== existing.amount) ||
            (input.paymentMethod !== undefined &&
              input.paymentMethod !== existing.paymentMethod) ||
            (input.category !== undefined &&
              input.category !== existing.category) ||
            (input.transactionDate !== undefined &&
              input.transactionDate !== existing.transactionDate)

          if (touchesFinancialFields) {
            throw new AppError(
              400,
              'Completed financial transactions cannot have amount, payment method, category, or date modified',
            )
          }
        }

        if (input.status && input.status !== existing.status) {
          const allowedNext = allowedTransitions[existing.status]
          if (!allowedNext.includes(input.status)) {
            throw new AppError(
              400,
              `Invalid status transition from ${existing.status} to ${input.status}`,
            )
          }
        }

        await tx
          .update(transactionsTable)
          .set({
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.paymentMethod !== undefined
              ? { paymentMethod: input.paymentMethod }
              : {}),
            ...(input.category !== undefined ? { category: input.category } : {}),
            ...(input.amount !== undefined
              ? { amount: input.amount.toFixed(2) }
              : {}),
            ...(input.transactionDate !== undefined
              ? { transactionDate: input.transactionDate }
              : {}),
          })
          .where(eq(transactionsTable.id, id))

        const [updatedRow] = await tx
          .select()
          .from(transactionsTable)
          .where(eq(transactionsTable.id, id))
          .limit(1)

        if (!updatedRow) {
          throw new AppError(404, 'Transaction not found')
        }

        const updated = mapTransactionRow(updatedRow)

        if (existing.status !== 'Completed' && updated.status === 'Completed') {
          await tx
            .update(customersTable)
            .set({
              totalSpent: sql`GREATEST(0, ${customersTable.totalSpent} + ${updated.amount})`,
            })
            .where(eq(customersTable.id, updated.customerId))
        } else if (
          existing.status === 'Completed' &&
          updated.status === 'Refunded'
        ) {
          await tx
            .update(customersTable)
            .set({
              totalSpent: sql`GREATEST(0, ${customersTable.totalSpent} - ${updated.amount})`,
            })
            .where(eq(customersTable.id, updated.customerId))
        }

        return updated
      })
    } catch (error) {
      mapDatabaseError(error, 'Failed to update transaction.')
    }
  },
}
