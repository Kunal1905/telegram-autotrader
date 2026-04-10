import { NextResponse } from 'next/server'
import { generateSession } from '@/lib/kite'
import fs from 'fs/promises'
import path from 'path'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const requestToken = url.searchParams.get('request_token')

    if (!requestToken) {
      return NextResponse.json({ error: 'Missing request_token' }, { status: 400 })
    }

    const accessToken = await generateSession(requestToken)

    const envPath = path.resolve(process.cwd(), '.env.local')
    let contents = ''

    try {
      contents = await fs.readFile(envPath, 'utf8')
    } catch {
      contents = ''
    }

    let finalContents = ''

    if (contents.includes('KITE_ACCESS_TOKEN=')) {
      finalContents = contents.replace(
        /^KITE_ACCESS_TOKEN=.*$/m,
        `KITE_ACCESS_TOKEN=${accessToken}`
      )
    } else {
      finalContents = contents.trimEnd() + `\nKITE_ACCESS_TOKEN=${accessToken}\n`
    }

    await fs.writeFile(envPath, finalContents, 'utf8')

    return NextResponse.json({
      ok: true,
      accessToken,
      message: 'Zerodha connected successfully. Restart the worker to apply the new token.'
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
