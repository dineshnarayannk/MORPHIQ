import type { RequestHandler } from 'express'
import { parseWithSchema } from '../middleware/validate'
import {
  createEmployeeSchema,
  employeeQuerySchema,
  updateEmployeeSchema,
} from '../schemas/employeeSchema'
import {
  employeeService,
  type EmployeeService,
} from '../services/employeeService'

export function createEmployeeController(
  service: EmployeeService = employeeService,
): {
  getEmployees: RequestHandler
  getEmployeeById: RequestHandler
  createEmployee: RequestHandler
  updateEmployee: RequestHandler
  deleteEmployee: RequestHandler
} {
  return {
    getEmployees: async (req, res) => {
      const query = parseWithSchema(
        employeeQuerySchema,
        req.query,
        'query parameters',
      )
      const result = await service.listEmployees(query)
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      })
    },

    getEmployeeById: async (req, res) => {
      const id = String(req.params.id)
      const employee = await service.getEmployeeById(id)
      res.status(200).json({
        success: true,
        data: employee,
      })
    },

    createEmployee: async (req, res) => {
      const payload = parseWithSchema(
        createEmployeeSchema,
        req.body,
        'employee payload',
      )
      const created = await service.createEmployee(payload)
      res.status(201).json({
        success: true,
        data: created,
        message: 'Employee added successfully',
      })
    },

    updateEmployee: async (req, res) => {
      const id = String(req.params.id)
      const payload = parseWithSchema(
        updateEmployeeSchema,
        req.body,
        'employee update payload',
      )
      const updated = await service.updateEmployee(id, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Employee updated successfully',
      })
    },

    deleteEmployee: async (req, res) => {
      const id = String(req.params.id)
      const deleted = await service.deleteEmployee(id)
      res.status(200).json({
        success: true,
        data: deleted,
        message: 'Employee removed successfully',
      })
    },
  }
}

const defaultCtrl = createEmployeeController()
export const getEmployees = defaultCtrl.getEmployees
export const getEmployeeById = defaultCtrl.getEmployeeById
export const createEmployee = defaultCtrl.createEmployee
export const updateEmployee = defaultCtrl.updateEmployee
export const deleteEmployee = defaultCtrl.deleteEmployee
