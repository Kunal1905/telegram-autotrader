import { getTodayTradeCount, isDuplicateTrade } from './db'
import type { Signal } from './parser'

export type RiskResult =
  | { allowed: true; quantity: number }
  | { allowed: false; reason: string }

export async function checkRisk(signal: Signal): Promise<RiskResult> {
  const maxTrades = Number(process.env.MAX_TRADES_PER_DAY ?? '5')
  const maxQty = Number(process.env.MAX_QUANTITY ?? '10')

  const todayCount = getTodayTradeCount()
  if (todayCount >= maxTrades) {
    return {
      allowed: false,
      reason: `Daily trade limit reached (${todayCount}/${maxTrades})`
    }
  }

  if (isDuplicateTrade(signal.symbol)) {
    return {
      allowed: false,
      reason: `Duplicate: ${signal.symbol} already traded today`
    }
  }

  if (signal.isOptions) {
    return { allowed: true, quantity: 1 }
  }

  return { allowed: true, quantity: maxQty }
}
