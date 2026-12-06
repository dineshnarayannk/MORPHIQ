import type { RequestHandler } from 'express'
import { parseWithSchema } from '../middleware/validate'
import {
  createCustomerSchema,
  customerQuerySchema,
  updateCustomerSchema,
} from '../schemas/customerSchema'
import {
  customerService,
  type CustomerService,
} from '../services/customerService'

export function createCustomerController(
  service: CustomerService = customerService,
): {
  getCustomers: RequestHandler
  getCustomerById: RequestHandler
  createCustomer: RequestHandler
  updateCustomer: RequestHandler
  deleteCustomer: RequestHandler
} {
  return {
    getCustomers: async (req, res) => {
      const query = parseWithSchema(
        customerQuerySchema,
        req.query,
        'query parameters',
      )
      const result = await service.listCustomers(query)
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      })
    },

    getCustomerById: async (req, res) => {
      const id = String(req.params.id)
      const customer = await service.getCustomerById(id)
      res.status(200).json({
        success: true,
        data: customer,
      })
    },

    createCustomer: async (req, res) => {
      const payload = parseWithSchema(
        createCustomerSchema,
        req.body,
        'customer payload',
      )
      const created = await service.createCustomer(payload)
      res.status(201).json({
        success: true,
        data: created,
        message: 'Customer created successfully',
      })
    },

    updateCustomer: async (req, res) => {
      const id = String(req.params.id)
      const payload = parseWithSchema(
        updateCustomerSchema,
        req.body,
        'customer update payload',
      )
      const updated = await service.updateCustomer(id, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Customer updated successfully',
      })
    },

    deleteCustomer: async (req, res) => {
      const id = String(req.params.id)
      const result = await service.deleteCustomer(id)
      res.status(200).json({
        success: true,
        data: result.deleted,
        message:
          result.removedTransactions > 0
            ? `Customer deleted along with ${result.removedTransactions} linked transaction(s)`
            : 'Customer deleted successfully',
      })
    },
  }
}

const defaultCtrl = createCustomerController()
export const getCustomers = defaultCtrl.getCustomers
export const getCustomerById = defaultCtrl.getCustomerById
export const createCustomer = defaultCtrl.createCustomer
export const updateCustomer = defaultCtrl.updateCustomer
export const deleteCustomer = defaultCtrl.deleteCustomer
