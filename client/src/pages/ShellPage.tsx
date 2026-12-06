import { useState } from 'react'
import { Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { apiClient } from '@/lib/apiClient'
import { useWorkspaceStore } from '@/store/workspaceStore'

type HealthResponse = {
  status: string
  service: string
  timestamp: string
  uptimeSeconds: number
}

export function ShellPage() {
  const { currentIntent, setCurrentIntent } = useWorkspaceStore()
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const checkHealth = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await apiClient.get<HealthResponse>('/health')
      setHealth(response.data)
    } catch (requestError) {
      setHealth(null)
      setError('Unable to reach backend health endpoint. Check server status and proxy config.')
      console.error(requestError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-10 md:px-8">
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">MORPHIQ</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Your workspace. Your intent. Your interface.</h1>
        <p className="mt-3 text-slate-600">
          Phase 1 initializes a resilient monorepo foundation for an intent-adaptive workspace.
        </p>
      </header>

      <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <label htmlFor="intent" className="text-sm font-medium text-slate-800">
            Current intent
          </label>
          <input
            id="intent"
            value={currentIntent}
            onChange={(event) => setCurrentIntent(event.target.value)}
            className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-400"
            placeholder="What do you want to accomplish?"
          />
        </div>
        <Button type="button" onClick={checkHealth} disabled={loading}>
          <Activity className="mr-2 h-4 w-4" aria-hidden="true" />
          {loading ? 'Checking...' : 'Check API Health'}
        </Button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Backend status</h2>
        {!health && !error && <p className="mt-3 text-slate-600">Run a health check to verify client-server connectivity.</p>}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {health && (
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>
              <span className="font-medium text-slate-900">Service:</span> {health.service}
            </p>
            <p>
              <span className="font-medium text-slate-900">Status:</span> {health.status}
            </p>
            <p>
              <span className="font-medium text-slate-900">Timestamp:</span> {health.timestamp}
            </p>
            <p>
              <span className="font-medium text-slate-900">Uptime:</span> {health.uptimeSeconds.toFixed(2)} seconds
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
