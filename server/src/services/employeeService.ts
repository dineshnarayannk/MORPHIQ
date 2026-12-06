import type { PaginatedResult } from '../models/common'
import type {
  CreateEmployeeInput,
  Employee,
  EmployeeQuery,
  UpdateEmployeeInput,
} from '../models/employee'
import {
  drizzleEmployeeRepository,
  type EmployeeRepository,
} from '../repositories/employee.repository'
import { AppError } from '../utils/appError'

export interface EmployeeService {
  listEmployees(query: EmployeeQuery): Promise<PaginatedResult<Employee>>
  getEmployeeById(id: string): Promise<Employee>
  createEmployee(input: CreateEmployeeInput): Promise<Employee>
  updateEmployee(id: string, input: UpdateEmployeeInput): Promise<Employee>
  deleteEmployee(id: string): Promise<Employee>
}

export function createEmployeeService(
  repository: EmployeeRepository = drizzleEmployeeRepository,
): EmployeeService {
  return {
    async listEmployees(query) {
      return repository.findAll(query)
    },

    async getEmployeeById(id) {
      const employee = await repository.findById(id)
      if (!employee) {
        throw new AppError(404, 'Employee not found')
      }
      return employee
    },

    async createEmployee(input) {
      const existingEmail = await repository.findByEmail(input.email)
      if (existingEmail) {
        throw new AppError(400, 'An employee with this email already exists')
      }

      if (input.employeeCode) {
        const existingCode = await repository.findByCode(input.employeeCode)
        if (existingCode) {
          throw new AppError(400, 'An employee with this code already exists')
        }
      }

      return repository.create(input)
    },

    async updateEmployee(id, input) {
      const existing = await repository.findById(id)
      if (!existing) {
        throw new AppError(404, 'Employee not found')
      }

      if (
        input.email &&
        input.email.toLowerCase() !== existing.email.toLowerCase()
      ) {
        const conflict = await repository.findByEmail(input.email)
        if (conflict && conflict.id !== id) {
          throw new AppError(
            400,
            'Another employee already uses this email address',
          )
        }
      }

      const updated = await repository.update(id, input)
      if (!updated) {
        throw new AppError(404, 'Employee not found')
      }
      return updated
    },

    async deleteEmployee(id) {
      const deleted = await repository.delete(id)
      if (!deleted) {
        throw new AppError(404, 'Employee not found')
      }
      return deleted
    },
  }
}

export const employeeService = createEmployeeService()
