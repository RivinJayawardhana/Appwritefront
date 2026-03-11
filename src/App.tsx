import { useState, useEffect, useCallback } from 'react'
import { trackEvent, listEvents, type Event, type TrackEventResponse } from './api'

const EVENT_TYPES = ['referral.created', 'page.view', 'customer.signup', 'custom'] as const

function App() {
  const [workspaceId, setWorkspaceId] = useState('ws_123')
  const [eventType, setEventType] = useState<string>('referral.created')
  const [customType, setCustomType] = useState('')
  const [referrerEmail, setReferrerEmail] = useState('alice@example.com')
  const [referredEmail, setReferredEmail] = useState('bob@example.com')
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(false)
  const [lastResult, setLastResult] = useState<TrackEventResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filterType, setFilterType] = useState<string>('')

  const typeValue = eventType === 'custom' ? customType : eventType

  const fetchEvents = useCallback(async () => {
    setFetchLoading(true)
    setError(null)
    try {
      const { events: evs } = await listEvents(workspaceId, filterType || undefined)
      setEvents(evs)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch')
    } finally {
      setFetchLoading(false)
    }
  }, [workspaceId, filterType])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId || !typeValue || !idempotencyKey.trim()) {
      setError('Workspace, type, and idempotency key are required')
      return
    }

    setLoading(true)
    setError(null)
    setLastResult(null)
    try {
      const payload = typeValue === 'referral.created'
        ? { referrerEmail, referredEmail }
        : { example: 'data', timestamp: new Date().toISOString() }

      const result = await trackEvent({
        workspaceId,
        type: typeValue,
        payload,
        idempotencyKey: idempotencyKey.trim(),
      })
      setLastResult(result)
      fetchEvents()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to track event')
    } finally {
      setLoading(false)
    }
  }

  const generateKey = () => {
    setIdempotencyKey(`${typeValue}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  }

  const formatDate = (s?: string) => {
    if (!s) return '—'
    const d = new Date(s)
    return d.toLocaleString()
  }

  const parsePayload = (p: string) => {
    try {
      return JSON.parse(p)
    } catch {
      return p
    }
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 font-['Sora',sans-serif] bg-gradient-to-br from-stone-950 via-stone-900/50 to-amber-950/20 bg-grid-pattern">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-stone-700/50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
              <span className="text-amber-400 text-xl font-bold">T</span>
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">testapp</h1>
              <p className="text-xs text-stone-500">Workspace CRM + Referral Pipeline</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Workspace ID"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              className="px-4 py-2 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 transition-all"
            />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-[400px_1fr] gap-8">
          {/* Form */}
          <aside className="space-y-6">
            <section className="glass rounded-2xl p-6 border border-stone-700/50 shadow-xl">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span className="w-2 h-5 rounded-full bg-amber-500" />
                Track Event
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-400 mb-1.5">Event Type</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="w-full sm:flex-1 px-4 py-2.5 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {eventType === 'custom' && (
                      <input
                        type="text"
                        placeholder="Custom type"
                        value={customType}
                        onChange={(e) => setCustomType(e.target.value)}
                        className="w-full sm:flex-1 px-4 py-2.5 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                    )}
                  </div>
                </div>

                {typeValue === 'referral.created' && (
                  <div className="space-y-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                    <input
                      type="email"
                      placeholder="Referrer email"
                      value={referrerEmail}
                      onChange={(e) => setReferrerEmail(e.target.value)}
                      className="w-full px-4 py-2 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                    <input
                      type="email"
                      placeholder="Referred email"
                      value={referredEmail}
                      onChange={(e) => setReferredEmail(e.target.value)}
                      className="w-full px-4 py-2 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-stone-400 mb-1.5">Idempotency Key</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. referral-invite-123"
                      value={idempotencyKey}
                      onChange={(e) => setIdempotencyKey(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                    <button
                      type="button"
                      onClick={generateKey}
                      className="px-3 py-2.5 rounded-lg bg-stone-700/50 hover:bg-stone-600/50 text-stone-300 text-xs font-medium transition-colors"
                    >
                      Generate
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {error}
                  </div>
                )}

                {lastResult && (
                  <div className={`p-3 rounded-lg border text-sm ${lastResult.created ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-amber-500/10 border-amber-500/30 text-amber-400'}`}>
                    {lastResult.created ? '✓ New event + referral created' : '↻ Idempotent: same key, no duplicate'}
                    {lastResult.referralId && (
                      <div className="mt-1 text-xs text-stone-500 truncate">referral: {lastResult.referralId}</div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-900 font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed glow-amber"
                >
                  {loading ? 'Sending…' : 'Track Event'}
                </button>
              </form>
              <p className="mt-3 text-xs text-stone-500">
                Use the same idempotency key twice to test: no duplicate events.
              </p>
            </section>
          </aside>

          {/* Events List */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <span className="w-2 h-5 rounded-full bg-amber-500" />
                Events
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-stone-800/80 border border-stone-600/50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="">All types</option>
                  {EVENT_TYPES.filter(t => t !== 'custom').map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button
                  onClick={fetchEvents}
                  disabled={fetchLoading}
                  className="px-4 py-2 rounded-lg bg-stone-700/50 hover:bg-stone-600/50 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {fetchLoading ? 'Refreshing…' : 'Refresh'}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {events.length === 0 && !fetchLoading && (
                <div className="glass rounded-2xl p-12 text-center text-stone-500 border border-stone-700/50">
                  No events yet. Track one to get started.
                </div>
              )}
              {events.map((ev) => (
                <div
                  key={ev.$id}
                  className="glass rounded-xl p-5 border border-stone-700/50 hover:border-amber-500/20 transition-all"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                          ev.type === 'referral.created'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-stone-700/50 text-stone-400'
                        }`}>
                          {ev.type}
                        </span>
                        <span className="text-xs text-stone-500 font-mono truncate">{ev.$id}</span>
                      </div>
                      <div className="text-sm text-stone-400 font-mono mb-2 truncate" title={ev.idempotencyKey}>
                        key: {ev.idempotencyKey}
                      </div>
                      <pre className="text-xs text-stone-500 bg-stone-900/50 rounded-lg p-3 overflow-x-auto max-h-24 overflow-y-auto">
                        {JSON.stringify(parsePayload(ev.payload), null, 2)}
                      </pre>
                    </div>
                    <div className="text-right text-xs text-stone-500 shrink-0">
                      {formatDate(ev.$createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-6 text-center text-sm text-stone-600">
        Appwrite + Coolify • Multi-tenant • Idempotent event pipeline
      </footer>
    </div>
  )
}

export default App
