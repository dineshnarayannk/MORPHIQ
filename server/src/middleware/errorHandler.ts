import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/appError'

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    })
    return
  }

  if (err instanceof ZodError) {
    const firstMessage = err.issues[0]?.message ?? 'Validation failed'
    res.status(400).json({
      success: false,
      message: firstMessage,
    })
    return
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    })
    return
  }

  console.error('Unhandled server error:', err)
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  })
}
