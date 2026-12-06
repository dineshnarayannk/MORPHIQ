import { z } from 'zod'

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const employeeDepartmentSchema = z.enum([
  'Engineering',
  'Sales',
  'Operations',
  'Finance',
  'Customer Success',
  'Human Resources',
])

export const employeeStatusSchema = z.enum(['Active', 'On Leave', 'Inactive'])

export const createEmployeeSchema = z.object({
  employeeCode: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(3).max(20).optional(),
  ),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Provide a valid email address'),
  department: employeeDepartmentSchema,
  designation: z.string().trim().min(2, 'Designation is required').max(100),
  salary: z.coerce.number().positive('Salary must be greater than zero').max(50000000),
  joiningDate: z.string().trim().regex(isoDateRegex, 'Joining date must be YYYY-MM-DD'),
  status: employeeStatusSchema.optional().default('Active'),
  performanceRating: z.coerce
    .number()
    .min(1, 'Rating must be between 1.0 and 5.0')
    .max(5, 'Rating must be between 1.0 and 5.0'),
})

export const updateEmployeeSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email('Provide a valid email address').optional(),
    department: employeeDepartmentSchema.optional(),
    designation: z.string().trim().min(2).max(100).optional(),
    salary: z.coerce.number().positive().max(50000000).optional(),
    joiningDate: z.string().trim().regex(isoDateRegex).optional(),
    status: employeeStatusSchema.optional(),
    performanceRating: z.coerce.number().min(1).max(5).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update employee',
  })

export const employeeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  department: z.preprocess(emptyToUndefined, employeeDepartmentSchema.optional()),
  status: z.preprocess(emptyToUndefined, employeeStatusSchema.optional()),
  sortBy: z.preprocess(
    emptyToUndefined,
    z
      .enum(['name', 'employeeCode', 'salary', 'joiningDate', 'performanceRating'])
      .default('employeeCode'),
  ),
  sortOrder: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).default('asc')),
})
