import { Router } from 'express'
import {
  createCustomerController,
} from '../controllers/customerController'
import type { CustomerService } from '../services/customerService'

export function createCustomerRouter(service?: CustomerService): Router {
  const ctrl = createCustomerController(service)
  const router = Router()

  router.get('/', ctrl.getCustomers)
  router.get('/:id', ctrl.getCustomerById)
  router.post('/', ctrl.createCustomer)
  router.patch('/:id', ctrl.updateCustomer)
  router.delete('/:id', ctrl.deleteCustomer)

  return router
}

export const customerRouter = createCustomerRouter()
