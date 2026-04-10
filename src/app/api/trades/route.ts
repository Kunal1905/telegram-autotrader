import { NextResponse } from 'next/server'
import { getRecentTrades } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const trades = getRecentTrades(50)
  return NextResponse.json({ trades })
}
