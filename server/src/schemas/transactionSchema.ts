import { z } from 'zod'

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const paymentMethodSchema = z.enum(['UPI', 'Card', 'Bank Transfer', 'NetBanking'])
export const transactionStatusSchema = z.enum([
  'Completed',
  'Pending',
  'Failed',
  'Refunded',
])

export const createTransactionSchema = z.object({
  customerId: z.string().trim().min(1, 'Customer ID is required'),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(100000000),
  paymentMethod: paymentMethodSchema,
  category: z.string().trim().min(2, 'Category is required').max(80),
  status: z.enum(['Completed', 'Pending']).optional().default('Pending'),
  transactionDate: z
    .string()
    .trim()
    .regex(isoDateRegex, 'Transaction date must be YYYY-MM-DD')
    .optional(),
  description: z.string().trim().min(3, 'Description must be at least 3 characters').max(240),
})

export const updateTransactionSchema = z
  .object({
    status: transactionStatusSchema.optional(),
    description: z.string().trim().min(3).max(240).optional(),
    paymentMethod: paymentMethodSchema.optional(),
    category: z.string().trim().min(2).max(80).optional(),
    amount: z.coerce.number().positive().max(100000000).optional(),
    transactionDate: z
      .string()
      .trim()
      .regex(isoDateRegex, 'Transaction date must be YYYY-MM-DD')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update transaction',
  })

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  status: z.preprocess(emptyToUndefined, transactionStatusSchema.optional()),
  paymentMethod: z.preprocess(emptyToUndefined, paymentMethodSchema.optional()),
  category: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  startDate: z.preprocess(
    emptyToUndefined,
    z.string().regex(isoDateRegex, 'startDate must be YYYY-MM-DD').optional(),
  ),
  endDate: z.preprocess(
    emptyToUndefined,
    z.string().regex(isoDateRegex, 'endDate must be YYYY-MM-DD').optional(),
  ),
  sortBy: z.preprocess(
    emptyToUndefined,
    z
      .enum(['transactionDate', 'amount', 'transactionNumber', 'customerName'])
      .default('transactionDate'),
  ),
  sortOrder: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).default('desc')),
})
