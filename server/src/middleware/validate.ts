import type { ZodType } from 'zod'
import { AppError } from '../utils/appError'

export function parseWithSchema<T>(schema: ZodType<T>, input: unknown, label: string): T {
  const result = schema.safeParse(input)
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of result.error.issues) {
      const pathKey = issue.path.length > 0 ? issue.path.join('.') : 'root'
      if (!fieldErrors[pathKey]) {
        fieldErrors[pathKey] = []
      }
      fieldErrors[pathKey].push(issue.message)
    }
    const firstIssue = result.error.issues[0]?.message ?? `Invalid ${label}`
    throw new AppError(400, firstIssue, fieldErrors)
  }
  return result.data
}
