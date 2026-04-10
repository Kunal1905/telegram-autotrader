import { NextResponse } from 'next/server'
import { getLoginUrl } from '@/lib/kite'

export async function GET() {
  return NextResponse.redirect(getLoginUrl())
}
