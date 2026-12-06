import { AppError } from './appError'

interface MysqlErrorLike {
  code?: string
  errno?: number
  message?: string
}

export function mapDatabaseError(error: unknown, fallbackMessage: string): never {
  if (error instanceof AppError) {
    throw error
  }

  const errObj = error as MysqlErrorLike | null
  const code = errObj?.code

  if (code === 'ER_DUP_ENTRY') {
    throw new AppError(400, 'A record with the same unique identifier or email already exists.')
  }

  if (
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'PROTOCOL_CONNECTION_LOST' ||
    code === 'ER_ACCESS_DENIED_ERROR' ||
    code === 'ER_BAD_DB_ERROR'
  ) {
    console.error('Database connectivity error:', code)
    throw new AppError(
      503,
      'TiDB Cloud database is currently unavailable. Please verify connection configuration.',
    )
  }

  console.error('Database operation failed:', code ?? 'UNKNOWN')
  throw new AppError(500, fallbackMessage)
}

export function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`)
}
