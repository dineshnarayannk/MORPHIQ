import axios from 'axios'
import { env } from '@/config/env'

export const apiClient = axios.create({
  baseURL: env.apiBasePath,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})
