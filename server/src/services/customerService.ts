import type { PaginatedResult } from '../models/common'
import type {
  CreateCustomerInput,
  Customer,
  CustomerQuery,
  UpdateCustomerInput,
} from '../models/customer'
import {
  drizzleCustomerRepository,
  type CustomerRepository,
} from '../repositories/customer.repository'
import { AppError } from '../utils/appError'

export interface CustomerService {
  listCustomers(query: CustomerQuery): Promise<PaginatedResult<Customer>>
  getCustomerById(id: string): Promise<Customer>
  createCustomer(input: CreateCustomerInput): Promise<Customer>
  updateCustomer(id: string, input: UpdateCustomerInput): Promise<Customer>
  deleteCustomer(
    id: string,
  ): Promise<{ deleted: Customer; removedTransactions: number }>
}

export function createCustomerService(
  repository: CustomerRepository = drizzleCustomerRepository,
): CustomerService {
  return {
    async listCustomers(query) {
      return repository.findAll(query)
    },

    async getCustomerById(id) {
      const customer = await repository.findById(id)
      if (!customer) {
        throw new AppError(404, 'Customer not found')
      }
      return customer
    },

    async createCustomer(input) {
      const existing = await repository.findByEmail(input.email)
      if (existing) {
        throw new AppError(400, 'A customer with this email already exists')
      }
      return repository.create(input)
    },

    async updateCustomer(id, input) {
      const existing = await repository.findById(id)
      if (!existing) {
        throw new AppError(404, 'Customer not found')
      }

      if (
        input.email &&
        input.email.toLowerCase() !== existing.email.toLowerCase()
      ) {
        const conflict = await repository.findByEmail(input.email)
        if (conflict && conflict.id !== id) {
          throw new AppError(
            400,
            'Another customer already uses this email address',
          )
        }
      }

      const updated = await repository.update(id, input)
      if (!updated) {
        throw new AppError(404, 'Customer not found')
      }
      return updated
    },

    async deleteCustomer(id) {
      const result = await repository.delete(id)
      if (!result) {
        throw new AppError(404, 'Customer not found')
      }
      return result
    },
  }
}

export const customerService = createCustomerService()
