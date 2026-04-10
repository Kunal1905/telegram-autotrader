import { NextResponse } from 'next/server'
import { parseSignal } from '@/lib/parser'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string }
    const text = typeof body.text === 'string' ? body.text : ''
    const signal = text ? parseSignal(text) : null
    return NextResponse.json({ signal })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
