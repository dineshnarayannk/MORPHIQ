import { checkDatabaseHealth, closeDatabasePool, inspectDatabaseConfig } from '../config/database'

async function checkConnectivity() {
  const summary = inspectDatabaseConfig()
  console.log('Database config:', {
    configured: summary.configured,
    host: summary.host,
    database: summary.database,
    sslEnabled: summary.sslEnabled,
  })

  const health = await checkDatabaseHealth()
  console.log('Database health:', health)

  if (!health.connected) {
    process.exitCode = 1
  }

  await closeDatabasePool()
}

void checkConnectivity()
