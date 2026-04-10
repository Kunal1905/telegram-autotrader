import { getKite } from './kite'
import { logTrade } from './db'
import { checkRisk } from './risk'
import type { Signal } from './parser'

function logWithTime(message: string): void {
  console.log(`[${new Date().toISOString()}] ${message}`)
}

function oppositeAction(action: 'BUY' | 'SELL'): 'BUY' | 'SELL' {
  return action === 'BUY' ? 'SELL' : 'BUY'
}

export async function executeTrade(signal: Signal): Promise<void> {
  try {
    const risk = await checkRisk(signal)

    if (!risk.allowed) {
      logWithTime(`Blocked ${signal.symbol}: ${risk.reason}`)
      logTrade({
        symbol: signal.symbol,
        action: signal.action,
        entry: signal.entry,
        sl: signal.sl,
        targets: signal.targets,
        quantity: null,
        status: 'blocked',
        reason: risk.reason,
        order_id: null,
        raw_text: signal.rawText,
        is_options: signal.isOptions ? 1 : 0
      })
      return
    }

    const kite = getKite()
    const exchange = signal.isOptions ? 'NFO' : 'NSE'

    try {
      logWithTime(`Placing order for ${signal.symbol} (${signal.action}) qty ${risk.quantity}`)

      const mainOrder = (await kite.placeOrder('regular', {
        exchange,
        tradingsymbol: signal.symbol,
        transaction_type: signal.action,
        quantity: risk.quantity,
        order_type: 'MARKET',
        product: 'MIS',
        variety: 'regular'
      })) as { order_id?: string }

      if (signal.sl !== undefined) {
        await kite.placeOrder('regular', {
          exchange,
          tradingsymbol: signal.symbol,
          transaction_type: oppositeAction(signal.action),
          quantity: risk.quantity,
          order_type: 'SL-M',
          trigger_price: signal.sl,
          product: 'MIS',
          variety: 'regular'
        })
      }

      logWithTime(`Executed ${signal.symbol} (${signal.action}) order_id=${mainOrder.order_id ?? 'NA'}`)
      logTrade({
        symbol: signal.symbol,
        action: signal.action,
        entry: signal.entry,
        sl: signal.sl,
        targets: signal.targets,
        quantity: risk.quantity,
        status: 'executed',
        reason: null,
        order_id: mainOrder.order_id ?? null,
        raw_text: signal.rawText,
        is_options: signal.isOptions ? 1 : 0
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      logWithTime(`Error executing ${signal.symbol}: ${message}`)
      logTrade({
        symbol: signal.symbol,
        action: signal.action,
        entry: signal.entry,
        sl: signal.sl,
        targets: signal.targets,
        quantity: risk.quantity,
        status: 'error',
        reason: message,
        order_id: null,
        raw_text: signal.rawText,
        is_options: signal.isOptions ? 1 : 0
      })
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    logWithTime(`Fatal trade error: ${message}`)
  }
}
