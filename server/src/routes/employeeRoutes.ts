import { Router } from 'express'
import { createEmployeeController } from '../controllers/employeeController'
import type { EmployeeService } from '../services/employeeService'

export function createEmployeeRouter(service?: EmployeeService): Router {
  const ctrl = createEmployeeController(service)
  const router = Router()

  router.get('/', ctrl.getEmployees)
  router.get('/:id', ctrl.getEmployeeById)
  router.post('/', ctrl.createEmployee)
  router.patch('/:id', ctrl.updateEmployee)
  router.delete('/:id', ctrl.deleteEmployee)

  return router
}

export const employeeRouter = createEmployeeRouter()
