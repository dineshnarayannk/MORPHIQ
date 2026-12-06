type ClientEnv = {
  apiBasePath: string
}

const rawApiBasePath = import.meta.env.VITE_API_BASE_PATH

export const env: ClientEnv = {
  apiBasePath:
    typeof rawApiBasePath === 'string' && rawApiBasePath.trim().length > 0
      ? rawApiBasePath
      : '/api',
}
