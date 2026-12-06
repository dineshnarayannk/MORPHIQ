import crypto from 'node:crypto'
import { and, asc, count, desc, eq, like, or, type SQL } from 'drizzle-orm'
import { getDb } from '../config/database'
import { reportsTable } from '../db/schema'
import type { PaginatedResult } from '../models/common'
import type {
  Report,
  ReportCategory,
  ReportFormat,
  ReportQuery,
  ReportStatus,
} from '../models/report'
import { escapeLikePattern, mapDatabaseError } from '../utils/dbError'

export interface ReportRepository {
  findAll(query: ReportQuery): Promise<PaginatedResult<Report>>
  findById(id: string): Promise<Report | null>
  create(report: Omit<Report, 'id'>): Promise<Report>
}

function mapReportRow(row: typeof reportsTable.$inferSelect): Report {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as ReportCategory,
    generatedAt: row.generatedAt,
    generatedBy: row.generatedBy,
    status: row.status as ReportStatus,
    format: row.format as ReportFormat,
    ...(row.metricsSnapshot ? { metricsSnapshot: row.metricsSnapshot } : {}),
  }
}

export const drizzleReportRepository: ReportRepository = {
  async findAll(query) {
    try {
      const db = getDb()
      const conditions: SQL[] = []

      if (query.category) {
        conditions.push(eq(reportsTable.category, query.category))
      }
      if (query.status) {
        conditions.push(eq(reportsTable.status, query.status))
      }
      if (query.search) {
        const pattern = `%${escapeLikePattern(query.search)}%`
        const searchCondition = or(
          like(reportsTable.title, pattern),
          like(reportsTable.description, pattern),
          like(reportsTable.generatedBy, pattern),
        )
        if (searchCondition) conditions.push(searchCondition)
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined
      const orderExpr =
        query.sortOrder === 'asc'
          ? asc(reportsTable.generatedAt)
          : desc(reportsTable.generatedAt)

      const [[countRow], rows] = await Promise.all([
        db.select({ value: count() }).from(reportsTable).where(whereClause),
        db
          .select()
          .from(reportsTable)
          .where(whereClause)
          .orderBy(orderExpr, desc(reportsTable.id))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ])

      const total = Number(countRow?.value ?? 0)
      const totalPages = Math.max(1, Math.ceil(total / query.limit))

      return {
        items: rows.map(mapReportRow),
        pagination: {
          page: Math.min(query.page, totalPages),
          limit: query.limit,
          total,
          totalPages,
        },
      }
    } catch (error) {
      mapDatabaseError(error, 'Failed to query reports.')
    }
  },

  async findById(id) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(reportsTable)
        .where(eq(reportsTable.id, id))
        .limit(1)
      return rows[0] ? mapReportRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to retrieve report.')
    }
  },

  async create(input) {
    try {
      const db = getDb()
      const id = `rep-${crypto.randomUUID().slice(0, 8)}`

      await db.insert(reportsTable).values({
        id,
        title: input.title,
        description: input.description,
        category: input.category,
        generatedAt: input.generatedAt,
        generatedBy: input.generatedBy,
        status: input.status,
        format: input.format,
        metricsSnapshot: input.metricsSnapshot ?? null,
      })

      const created = await this.findById(id)
      if (!created) {
        throw new Error('Report insert did not persist')
      }
      return created
    } catch (error) {
      mapDatabaseError(error, 'Failed to save report.')
    }
  },
}
