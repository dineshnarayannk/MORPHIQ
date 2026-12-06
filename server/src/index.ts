import { app } from './app'
import {
  checkDatabaseHealth,
  closeDatabasePool,
  inspectDatabaseConfig,
} from './config/database'
import { env } from './config/env'

const dbSummary = inspectDatabaseConfig()
if (!dbSummary.configured) {
  console.warn(
    `MORPHIQ database warning: ${dbSummary.reason ?? 'TiDB Cloud credentials are not configured.'}`,
  )
} else {
  console.log(
    `MORPHIQ database target: ${dbSummary.host}/${dbSummary.database} (TLS=${dbSummary.sslEnabled})`,
  )
  void checkDatabaseHealth().then((health) => {
    if (health.connected) {
      console.log(`TiDB Cloud connectivity verified (${health.latencyMs}ms).`)
    } else {
      console.error(`TiDB Cloud connectivity check failed: ${health.error}`)
    }
  })
}

const server = app.listen(env.PORT, () => {
  console.log(`MORPHIQ server listening on http://localhost:${env.PORT}`)
})

async function shutdown(signal: string) {
  console.log(`Received ${signal}. Closing server and database pool...`)
  server.close(async () => {
    await closeDatabasePool()
    process.exit(0)
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
