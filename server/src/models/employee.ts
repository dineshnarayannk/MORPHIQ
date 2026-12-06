import type { SortOrder } from './common'

export type EmployeeDepartment =
  | 'Engineering'
  | 'Sales'
  | 'Operations'
  | 'Finance'
  | 'Customer Success'
  | 'Human Resources'

export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive'

export interface Employee {
  id: string
  employeeCode: string
  name: string
  email: string
  department: EmployeeDepartment
  designation: string
  salary: number
  joiningDate: string
  status: EmployeeStatus
  performanceRating: number
}

export interface CreateEmployeeInput {
  employeeCode?: string
  name: string
  email: string
  department: EmployeeDepartment
  designation: string
  salary: number
  joiningDate: string
  status?: EmployeeStatus
  performanceRating: number
}

export interface UpdateEmployeeInput {
  name?: string
  email?: string
  department?: EmployeeDepartment
  designation?: string
  salary?: number
  joiningDate?: string
  status?: EmployeeStatus
  performanceRating?: number
}

export type EmployeeSortField =
  | 'name'
  | 'employeeCode'
  | 'salary'
  | 'joiningDate'
  | 'performanceRating'

export interface EmployeeQuery {
  page: number
  limit: number
  search?: string
  department?: EmployeeDepartment
  status?: EmployeeStatus
  sortBy: EmployeeSortField
  sortOrder: SortOrder
}
