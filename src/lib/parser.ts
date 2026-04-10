export type Signal = {
  action: 'BUY' | 'SELL'
  symbol: string
  entry: number
  sl?: number
  targets: number[]
  isOptions: boolean
  rawText: string
}

function extractSlTargets(text: string): { sl?: number; targets: number[] } {
  const slMatch = text.match(/\bSL\s+(\d+(?:\.\d+)?)/)
  const sl = slMatch ? Number(slMatch[1]) : undefined

  const targetMatch = text.match(/\b(TARGET|TGT|TP)\s+([0-9.\s/]+)/)
  let targets: number[] = []

  if (targetMatch) {
    const nums = targetMatch[2].match(/\d+(?:\.\d+)?/g)
    targets = nums ? nums.map(n => Number(n)) : []
  }

  return { sl, targets }
}

export function parseSignal(text: string): Signal | null {
  try {
    const rawText = text
    const normalized = text.toUpperCase().trim()
    const compact = normalized.replace(/\s+/g, ' ')

    const { sl, targets } = extractSlTargets(compact)

    const optionsFull = compact.match(
      /\b(BUY|SELL)\s+([A-Z0-9]+(?:CE|PE))\s+(ABOVE|@|AT)\s+(\d+(?:\.\d+)?)/
    )

    if (optionsFull) {
      return {
        action: optionsFull[1] as 'BUY' | 'SELL',
        symbol: optionsFull[2],
        entry: Number(optionsFull[4]),
        sl,
        targets,
        isOptions: true,
        rawText
      }
    }

    const optionsSplit = compact.match(
      /\b(BUY|SELL)\s+([A-Z]+)\s+(\d{4,6})\s+(CE|PE)\s+(ABOVE|@|AT)\s+(\d+(?:\.\d+)?)/
    )

    if (optionsSplit) {
      const symbol = `${optionsSplit[2]}${optionsSplit[3]}${optionsSplit[4]}`
      return {
        action: optionsSplit[1] as 'BUY' | 'SELL',
        symbol,
        entry: Number(optionsSplit[6]),
        sl,
        targets,
        isOptions: true,
        rawText
      }
    }

    const equity = compact.match(
      /\b(BUY|SELL)\s+([A-Z0-9&-]+)\s+(ABOVE|@|AT)\s+(\d+(?:\.\d+)?)/
    )

    if (equity) {
      return {
        action: equity[1] as 'BUY' | 'SELL',
        symbol: equity[2],
        entry: Number(equity[4]),
        sl,
        targets,
        isOptions: false,
        rawText
      }
    }

    return null
  } catch {
    return null
  }
}
