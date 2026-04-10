import Database from 'better-sqlite3'
import path from 'path'

export type TradeLog = {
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

const dbPath = path.resolve(process.cwd(), 'trades.db')
const db = new Database(dbPath)

db.exec(`
  CREATE TABLE IF NOT EXISTS trades (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol      TEXT NOT NULL,
    action      TEXT NOT NULL,
    entry       REAL,
    sl          REAL,
    targets     TEXT,
    quantity    INTEGER,
    status      TEXT NOT NULL,
    reason      TEXT,
    order_id    TEXT,
    raw_text    TEXT,
    is_options  INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
  )
`)

export function logTrade(data: TradeLog): void {
  const stmt = db.prepare(`
    INSERT INTO trades (
      symbol,
      action,
      entry,
      sl,
      targets,
      quantity,
      status,
      reason,
      order_id,
      raw_text,
      is_options
    ) VALUES (
      @symbol,
      @action,
      @entry,
      @sl,
      @targets,
      @quantity,
      @status,
      @reason,
      @order_id,
      @raw_text,
      @is_options
    )
  `)

  stmt.run({
    symbol: data.symbol,
    action: data.action,
    entry: data.entry ?? null,
    sl: data.sl ?? null,
    targets: data.targets ? JSON.stringify(data.targets) : null,
    quantity: data.quantity ?? null,
    status: data.status,
    reason: data.reason ?? null,
    order_id: data.order_id ?? null,
    raw_text: data.raw_text ?? null,
    is_options: data.is_options ?? 0
  })
}

export function getTodayTradeCount(): number {
  const row = db
    .prepare(
      `SELECT COUNT(*) as count FROM trades WHERE status = 'executed' AND date(created_at) = date('now','localtime')`
    )
    .get() as { count: number }

  return row?.count ?? 0
}

export function isDuplicateTrade(symbol: string): boolean {
  const row = db
    .prepare(
      `SELECT COUNT(*) as count FROM trades WHERE status = 'executed' AND symbol = ? AND date(created_at) = date('now','localtime')`
    )
    .get(symbol) as { count: number }

  return (row?.count ?? 0) > 0
}

export function getRecentTrades(limit: number = 50): TradeLog[] {
  const rows = db
    .prepare(
      `SELECT * FROM trades ORDER BY datetime(created_at) DESC LIMIT ?`
    )
    .all(limit) as TradeLog[]

  return rows.map(row => ({
    ...row,
    targets: row.targets ? (JSON.parse(row.targets as unknown as string) as number[]) : null
  }))
}
