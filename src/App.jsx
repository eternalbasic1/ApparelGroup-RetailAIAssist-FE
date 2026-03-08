import { useState, useEffect } from 'react'
import Chat from './Chat.jsx'
import { getDashboard, getHealth } from './api.js'

// --- Dashboard Stat Card ---
function StatCard({ icon, label, value, sub, accent }) {
  return (
    <div className={`bg-panel border rounded-xl p-4 ${accent ? 'border-accent/30' : 'border-border'}`}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-xl">{icon}</span>
        {accent && <span className="w-2 h-2 rounded-full bg-accent animate-pulse-slow" />}
      </div>
      <p className="text-text-dim text-xs font-mono uppercase tracking-widest mb-1">{label}</p>
      <p className="text-text font-display text-xl font-bold leading-tight">{value}</p>
      {sub && <p className="text-subtle text-xs mt-1 font-body">{sub}</p>}
    </div>
  )
}

// --- Alert Banner ---
function AlertStrip({ alerts }) {
  if (!alerts?.length) return null
  return (
    <div className="px-4 py-2 space-y-1">
      {alerts.map((a, i) => (
        <div key={i} className="flex items-center gap-2 bg-orange-950/30 border border-orange-800/30 rounded-lg px-3 py-2 text-orange-300 text-xs font-mono">
          {a}
        </div>
      ))}
    </div>
  )
}

// --- Status Dot ---
function StatusDot({ ok, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-red-500'} ${ok ? 'animate-pulse-slow' : ''}`} />
      <span className="text-xs font-mono text-subtle">{label}</span>
    </div>
  )
}

// --- Main App ---
export default function App() {
  const [dashboard, setDashboard] = useState(null)
  const [health, setHealth] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    // Load dashboard data
    getDashboard()
      .then(setDashboard)
      .catch(() => setDashboard(null))

    // Check system health
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ backend: 'error', ollama_running: false }))

    // Refresh dashboard every 30s
    const interval = setInterval(() => {
      getDashboard().then(setDashboard).catch(() => {})
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  const backendOk = health?.backend === 'ok'
  const ollamaOk = health?.ollama_running === true

  const formatCurrency = (n) => n ? `AED ${(n / 1000).toFixed(1)}K` : '—'
  const formatPct = (n) => n !== undefined ? `${n > 0 ? '+' : ''}${n}%` : '—'

  return (
    <div className="noise min-h-screen bg-obsidian flex flex-col">
      {/* Top Header */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm flex-shrink-0 z-50">
        <div className="flex items-center justify-between px-5 py-3.5">
          {/* Logo + Brand */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(v => !v)}
              className="text-subtle hover:text-text transition-colors mr-1 hidden md:block"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-purple-700 flex items-center justify-center text-sm font-bold glow-orange">
              A
            </div>
            <div>
              <h1 className="font-display font-bold text-text text-sm leading-none">
                Retail AI Assistant
              </h1>
              <p className="text-subtle text-xs font-mono mt-0.5">Apparel Group · Internal</p>
            </div>
          </div>

          {/* Status indicators */}
          <div className="flex items-center gap-4">
            {health && (
              <>
                <StatusDot ok={backendOk} label="Backend" />
                <StatusDot ok={ollamaOk} label="Ollama" />
              </>
            )}
            <div className="text-subtle text-xs font-mono hidden sm:block">
              {new Date().toLocaleDateString('en-AE', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Dashboard */}
        {sidebarOpen && (
          <aside className="w-72 border-r border-border bg-surface flex-shrink-0 flex flex-col overflow-y-auto hidden md:flex">
            <div className="px-4 pt-5 pb-3">
              <p className="text-subtle text-xs font-mono uppercase tracking-widest mb-4">Today's Overview</p>

              <div className="space-y-3">
                <StatCard
                  icon="💰"
                  label="Total Sales"
                  value={formatCurrency(dashboard?.total_sales_today)}
                  sub={dashboard ? `${formatPct(dashboard.sales_diff_pct)} vs yesterday` : 'Loading...'}
                  accent={false}
                />
                <StatCard
                  icon="🏆"
                  label="Top Store"
                  value={dashboard?.top_store?.split(' ').slice(0, 2).join(' ') || '—'}
                  sub={dashboard ? `${formatCurrency(dashboard.top_store_sales)} today` : 'Loading...'}
                  accent={true}
                />
                <StatCard
                  icon="📦"
                  label="Low Stock Items"
                  value={dashboard?.low_inventory_count ?? '—'}
                  sub="products below reorder level"
                  accent={dashboard?.low_inventory_count > 3}
                />
                <StatCard
                  icon="📉"
                  label="Weakest Store"
                  value={dashboard?.worst_store?.split(' ').slice(0, 2).join(' ') || '—'}
                  sub={dashboard ? `${formatPct(dashboard.worst_store_drop)} vs yesterday` : 'Loading...'}
                  accent={false}
                />
              </div>
            </div>

            {/* Alerts section */}
            {dashboard?.alerts?.length > 0 && (
              <div className="mt-2">
                <p className="px-4 text-subtle text-xs font-mono uppercase tracking-widest mb-2">Alerts</p>
                <AlertStrip alerts={dashboard.alerts} />
              </div>
            )}

            {/* Critical stock list */}
            {dashboard?.critical_items?.length > 0 && (
              <div className="px-4 mt-4">
                <p className="text-subtle text-xs font-mono uppercase tracking-widest mb-3">Critical Stock</p>
                <div className="space-y-2">
                  {dashboard.critical_items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between bg-panel border border-red-900/30 rounded-lg px-3 py-2">
                      <div>
                        <p className="text-text text-xs font-body">{item.product}</p>
                        <p className="text-subtle text-xs font-mono">{item.store.split(' ').slice(0, 2).join(' ')}</p>
                      </div>
                      <span className="text-red-400 text-xs font-mono font-bold">{item.stock} left</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Model info */}
            <div className="mt-auto px-4 py-4 border-t border-border">
              <p className="text-subtle text-xs font-mono mb-1">AI Model</p>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${ollamaOk ? 'bg-emerald-500' : 'bg-red-500'}`} />
                <span className="text-text-dim text-xs font-mono">
                  {ollamaOk
                    ? `Ollama · ${health?.available_models?.[0] || 'llama3'}`
                    : 'Ollama offline'}
                </span>
              </div>
            </div>
          </aside>
        )}

        {/* Chat Panel */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <Chat ollamaStatus={ollamaOk} />
        </main>
      </div>
    </div>
  )
}
