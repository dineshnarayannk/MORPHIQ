import { z } from 'zod'

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

export const reportCategorySchema = z.enum([
  'Financial',
  'Customer',
  'Operations',
  'Workforce',
])
export const reportStatusSchema = z.enum(['Ready', 'Archived'])
export const reportFormatSchema = z.enum(['PDF', 'CSV', 'XLSX'])

export const createReportSchema = z.object({
  title: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(3, 'Title must be at least 3 characters').max(140).optional(),
  ),
  description: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(5).max(300).optional(),
  ),
  category: reportCategorySchema,
  generatedBy: z.preprocess(emptyToUndefined, z.string().trim().min(2).max(80).optional()),
  format: reportFormatSchema.default('PDF'),
})

export const reportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  category: z.preprocess(emptyToUndefined, reportCategorySchema.optional()),
  status: z.preprocess(emptyToUndefined, reportStatusSchema.optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  sortOrder: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).default('desc')),
})
