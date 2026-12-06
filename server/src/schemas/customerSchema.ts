import { z } from 'zod'

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

export const customerSegmentSchema = z.enum(['Enterprise', 'Business', 'Individual'])
export const customerStatusSchema = z.enum(['Active', 'Inactive'])

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Provide a valid email address'),
  phone: z
    .string()
    .trim()
    .min(8, 'Phone number must be at least 8 characters')
    .max(20, 'Phone number is too long'),
  company: z.string().trim().min(2, 'Company name must be at least 2 characters').max(120),
  location: z.string().trim().min(2, 'Location must be at least 2 characters').max(80),
  customerSegment: customerSegmentSchema,
  status: customerStatusSchema.optional().default('Active'),
})

export const updateCustomerSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email('Provide a valid email address').optional(),
    phone: z.string().trim().min(8).max(20).optional(),
    company: z.string().trim().min(2).max(120).optional(),
    location: z.string().trim().min(2).max(80).optional(),
    customerSegment: customerSegmentSchema.optional(),
    status: customerStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update customer',
  })

export const customerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  status: z.preprocess(emptyToUndefined, customerStatusSchema.optional()),
  customerSegment: z.preprocess(emptyToUndefined, customerSegmentSchema.optional()),
  sortBy: z.preprocess(
    emptyToUndefined,
    z.enum(['name', 'company', 'totalSpent', 'createdAt']).default('createdAt'),
  ),
  sortOrder: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).default('desc')),
})
