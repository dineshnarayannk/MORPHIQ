import crypto from 'node:crypto'
import { and, asc, count, desc, eq, like, or, sql, type SQL } from 'drizzle-orm'
import { getDb } from '../config/database'
import { employeesTable } from '../db/schema'
import type { PaginatedResult } from '../models/common'
import type {
  CreateEmployeeInput,
  Employee,
  EmployeeDepartment,
  EmployeeQuery,
  EmployeeStatus,
  UpdateEmployeeInput,
} from '../models/employee'
import { escapeLikePattern, mapDatabaseError } from '../utils/dbError'

export interface EmployeeRepository {
  findAll(query: EmployeeQuery): Promise<PaginatedResult<Employee>>
  findAllRaw(): Promise<Employee[]>
  findById(id: string): Promise<Employee | null>
  findByEmail(email: string): Promise<Employee | null>
  findByCode(employeeCode: string): Promise<Employee | null>
  create(input: CreateEmployeeInput): Promise<Employee>
  update(id: string, input: UpdateEmployeeInput): Promise<Employee | null>
  delete(id: string): Promise<Employee | null>
}

function mapEmployeeRow(row: typeof employeesTable.$inferSelect): Employee {
  return {
    id: row.id,
    employeeCode: row.employeeCode,
    name: row.name,
    email: row.email,
    department: row.department as EmployeeDepartment,
    designation: row.designation,
    salary: Number(row.salary),
    joiningDate: row.joiningDate,
    status: row.status as EmployeeStatus,
    performanceRating: Number(row.performanceRating),
  }
}

export const drizzleEmployeeRepository: EmployeeRepository = {
  async findAll(query) {
    try {
      const db = getDb()
      const conditions: SQL[] = []

      if (query.department) {
        conditions.push(eq(employeesTable.department, query.department))
      }
      if (query.status) {
        conditions.push(eq(employeesTable.status, query.status))
      }
      if (query.search) {
        const pattern = `%${escapeLikePattern(query.search)}%`
        const searchCondition = or(
          like(employeesTable.name, pattern),
          like(employeesTable.employeeCode, pattern),
          like(employeesTable.designation, pattern),
          like(employeesTable.email, pattern),
        )
        if (searchCondition) conditions.push(searchCondition)
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined

      const sortColumn = (() => {
        switch (query.sortBy) {
          case 'name':
            return employeesTable.name
          case 'salary':
            return employeesTable.salary
          case 'joiningDate':
            return employeesTable.joiningDate
          case 'performanceRating':
            return employeesTable.performanceRating
          case 'employeeCode':
          default:
            return employeesTable.employeeCode
        }
      })()

      const orderExpr =
        query.sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn)

      const [[countRow], rows] = await Promise.all([
        db.select({ value: count() }).from(employeesTable).where(whereClause),
        db
          .select()
          .from(employeesTable)
          .where(whereClause)
          .orderBy(orderExpr, asc(employeesTable.id))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ])

      const total = Number(countRow?.value ?? 0)
      const totalPages = Math.max(1, Math.ceil(total / query.limit))

      return {
        items: rows.map(mapEmployeeRow),
        pagination: {
          page: Math.min(query.page, totalPages),
          limit: query.limit,
          total,
          totalPages,
        },
      }
    } catch (error) {
      mapDatabaseError(error, 'Failed to query employees.')
    }
  },

  async findAllRaw() {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(employeesTable)
        .orderBy(asc(employeesTable.employeeCode))
      return rows.map(mapEmployeeRow)
    } catch (error) {
      mapDatabaseError(error, 'Failed to load employees.')
    }
  },

  async findById(id) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(employeesTable)
        .where(eq(employeesTable.id, id))
        .limit(1)
      return rows[0] ? mapEmployeeRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to retrieve employee.')
    }
  },

  async findByEmail(email) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(employeesTable)
        .where(sql`LOWER(${employeesTable.email}) = LOWER(${email})`)
        .limit(1)
      return rows[0] ? mapEmployeeRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to look up employee email.')
    }
  },

  async findByCode(employeeCode) {
    try {
      const db = getDb()
      const rows = await db
        .select()
        .from(employeesTable)
        .where(sql`LOWER(${employeesTable.employeeCode}) = LOWER(${employeeCode})`)
        .limit(1)
      return rows[0] ? mapEmployeeRow(rows[0]) : null
    } catch (error) {
      mapDatabaseError(error, 'Failed to look up employee code.')
    }
  },

  async create(input) {
    try {
      const db = getDb()
      const id = `emp-${crypto.randomUUID().slice(0, 8)}`
      const employeeCode =
        input.employeeCode ?? `EMP-${Math.floor(2000 + Math.random() * 8000)}`

      await db.insert(employeesTable).values({
        id,
        employeeCode,
        name: input.name,
        email: input.email,
        department: input.department,
        designation: input.designation,
        salary: input.salary.toFixed(2),
        joiningDate: input.joiningDate,
        status: input.status ?? 'Active',
        performanceRating: input.performanceRating.toFixed(1),
      })

      const created = await this.findById(id)
      if (!created) {
        throw new Error('Employee insert did not persist')
      }
      return created
    } catch (error) {
      mapDatabaseError(error, 'Failed to add employee.')
    }
  },

  async update(id, input) {
    try {
      const db = getDb()
      const existing = await this.findById(id)
      if (!existing) return null

      await db
        .update(employeesTable)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.department !== undefined
            ? { department: input.department }
            : {}),
          ...(input.designation !== undefined
            ? { designation: input.designation }
            : {}),
          ...(input.salary !== undefined
            ? { salary: input.salary.toFixed(2) }
            : {}),
          ...(input.joiningDate !== undefined
            ? { joiningDate: input.joiningDate }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.performanceRating !== undefined
            ? { performanceRating: input.performanceRating.toFixed(1) }
            : {}),
        })
        .where(eq(employeesTable.id, id))

      return this.findById(id)
    } catch (error) {
      mapDatabaseError(error, 'Failed to update employee.')
    }
  },

  async delete(id) {
    try {
      const db = getDb()
      const existing = await this.findById(id)
      if (!existing) return null

      await db.delete(employeesTable).where(eq(employeesTable.id, id))
      return existing
    } catch (error) {
      mapDatabaseError(error, 'Failed to delete employee.')
    }
  },
}
