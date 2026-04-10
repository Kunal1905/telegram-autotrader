'use client'

import { useEffect, useMemo, useState } from 'react'

type TradeLog = {
  id?: number
  symbol: string
  action: string
  entry?: number | null
  sl?: number | null
  targets?: number[] | null
  quantity?: number | null
  status: string
  reason?: string | null
  order_id?: string | null
  raw_text?: string | null
  is_options?: number
  created_at?: string
}

type SignalPreview = {
  action: 'BUY' | 'SELL'
  symbol: string
  entry: number
  sl?: number
  targets: number[]
  isOptions: boolean
  rawText: string
}

export default function DashboardPage() {
  const [trades, setTrades] = useState<TradeLog[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [testText, setTestText] = useState('')
  const [parsedSignal, setParsedSignal] = useState<SignalPreview | null>(null)
  const [parseMessage, setParseMessage] = useState('')

  const fetchTrades = async () => {
    try {
      const res = await fetch('/api/trades', { cache: 'no-store' })
      const data = (await res.json()) as { trades: TradeLog[] }
      setTrades(data.trades || [])
      setLastUpdated(new Date())
    } catch {
      setParseMessage('Failed to refresh trades')
    }
  }

  useEffect(() => {
    fetchTrades()
    const timer = setInterval(fetchTrades, 5000)
    return () => clearInterval(timer)
  }, [])

  const todayKey = new Date().toDateString()

  const stats = useMemo(() => {
    const todayTrades = trades.filter(t => {
      if (!t.created_at) return false
      return new Date(t.created_at).toDateString() === todayKey
    })

    const executed = todayTrades.filter(t => t.status === 'executed').length
    const blocked = todayTrades.filter(t => t.status === 'blocked').length
    const errors = todayTrades.filter(t => t.status === 'error').length

    return {
      executed,
      blocked,
      errors,
      total: trades.length
    }
  }, [trades, todayKey])

  const testParser = async () => {
    setParseMessage('')
    setParsedSignal(null)

    try {
      const res = await fetch('/api/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: testText })
      })

      const data = (await res.json()) as { signal: SignalPreview | null }
      if (data.signal) {
        setParsedSignal(data.signal)
      } else {
        setParseMessage('No valid signal pattern found')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Parser request failed'
      setParseMessage(message)
    }
  }

  return (
    <main
      style={{
        padding: '2rem',
        maxWidth: '960px',
        margin: '0 auto'
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '2rem'
        }}
      >
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>
            Auto-trader dashboard
          </h1>
          <p style={{ color: '#666', fontSize: '0.95rem' }}>
            {new Date().toLocaleDateString()}
          </p>
        </div>
        <a
          href="/api/kite/login"
          style={{
            background: '#111',
            color: '#fff',
            padding: '0.65rem 1.1rem',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '0.95rem'
          }}
        >
          Connect Zerodha
        </a>
      </header>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}
      >
        {[
          { label: "Today's executed trades", value: stats.executed },
          { label: "Today's blocked signals", value: stats.blocked },
          { label: "Today's errors", value: stats.errors },
          { label: 'Total trades all-time', value: stats.total }
        ].map(item => (
          <div
            key={item.label}
            style={{
              background: '#f5f5f5',
              borderRadius: '10px',
              padding: '1rem 1.5rem'
            }}
          >
            <div style={{ fontSize: '13px', color: '#666' }}>{item.label}</div>
            <div style={{ fontSize: '28px', fontWeight: 500 }}>{item.value}</div>
          </div>
        ))}
      </section>

      <section
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '1.5rem',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.05)',
          marginBottom: '2rem'
        }}
      >
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
          Signal tester
        </h2>
        <textarea
          value={testText}
          onChange={e => setTestText(e.target.value)}
          rows={5}
          placeholder="Paste a Telegram signal here"
          style={{
            width: '100%',
            borderRadius: '8px',
            border: '1px solid #ddd',
            padding: '0.75rem',
            fontSize: '0.95rem',
            marginBottom: '0.75rem'
          }}
        />
        <button
          onClick={testParser}
          style={{
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            padding: '0.6rem 1rem',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Test parser
        </button>

        <div style={{ marginTop: '1rem' }}>
          {parsedSignal ? (
            <div
              style={{
                background: '#f8fafc',
                borderRadius: '10px',
                padding: '1rem',
                border: '1px solid #e2e8f0'
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                Parsed signal
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                Action: {parsedSignal.action}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                Symbol: {parsedSignal.symbol}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                Entry: {parsedSignal.entry}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                SL: {parsedSignal.sl ?? '—'}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                Targets: {parsedSignal.targets.length > 0 ? parsedSignal.targets.join(', ') : '—'}
              </div>
            </div>
          ) : (
            <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              {parseMessage || 'No signal parsed yet'}
            </div>
          )}
        </div>
      </section>

      <section
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '1.5rem',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.05)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem'
          }}
        >
          <h2 style={{ fontSize: '1.2rem' }}>Recent trades</h2>
          <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
            Last updated {lastUpdated ? lastUpdated.toLocaleTimeString() : '—'}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              tableLayout: 'fixed',
              borderCollapse: 'collapse',
              fontSize: '0.9rem'
            }}
          >
            <thead>
              <tr style={{ textAlign: 'left', color: '#6b7280' }}>
                {['Time', 'Symbol', 'Action', 'Entry', 'SL', 'Qty', 'Status', 'Order ID'].map(
                  label => (
                    <th key={label} style={{ paddingBottom: '0.75rem' }}>
                      {label}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {trades.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '0.75rem 0', color: '#6b7280' }}>
                    No trades yet
                  </td>
                </tr>
              ) : (
                trades.map(trade => (
                  <tr key={`${trade.id}-${trade.created_at}`}>
                    <td style={{ padding: '0.6rem 0' }}>
                      {trade.created_at
                        ? new Date(trade.created_at).toLocaleTimeString()
                        : '—'}
                    </td>
                    <td style={{ padding: '0.6rem 0' }}>{trade.symbol}</td>
                    <td
                      style={{
                        padding: '0.6rem 0',
                        color: trade.action === 'BUY' ? '#16a34a' : '#dc2626',
                        fontWeight: 600
                      }}
                    >
                      {trade.action}
                    </td>
                    <td style={{ padding: '0.6rem 0' }}>{trade.entry ?? '—'}</td>
                    <td style={{ padding: '0.6rem 0' }}>{trade.sl ?? '—'}</td>
                    <td style={{ padding: '0.6rem 0' }}>{trade.quantity ?? '—'}</td>
                    <td style={{ padding: '0.6rem 0' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          background:
                            trade.status === 'executed'
                              ? '#dcfce7'
                              : trade.status === 'blocked'
                              ? '#fef3c7'
                              : '#fee2e2',
                          color:
                            trade.status === 'executed'
                              ? '#166534'
                              : trade.status === 'blocked'
                              ? '#92400e'
                              : '#991b1b'
                        }}
                      >
                        {trade.status}
                      </div>
                      {(trade.status === 'blocked' || trade.status === 'error') && trade.reason && (
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.2rem' }}>
                          {trade.reason}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem 0' }}>{trade.order_id ?? '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
