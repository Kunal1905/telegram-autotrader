import { KiteConnect } from 'kiteconnect'

let kite: KiteConnect | null = null

export function getKite(): KiteConnect {
  const apiKey = process.env.KITE_API_KEY
  const accessToken = process.env.KITE_ACCESS_TOKEN

  if (!apiKey) {
    throw new Error('KITE_API_KEY is missing in .env.local')
  }
  if (!accessToken) {
    throw new Error('KITE_ACCESS_TOKEN is missing in .env.local')
  }

  if (!kite) {
    kite = new KiteConnect({ api_key: apiKey })
  }

  kite.setAccessToken(accessToken)
  return kite
}

export function getLoginUrl(): string {
  const apiKey = process.env.KITE_API_KEY
  if (!apiKey) {
    throw new Error('KITE_API_KEY is missing in .env.local')
  }

  const client = new KiteConnect({ api_key: apiKey })
  return client.getLoginURL()
}

export async function generateSession(requestToken: string): Promise<string> {
  const apiKey = process.env.KITE_API_KEY
  const apiSecret = process.env.KITE_API_SECRET

  if (!apiKey) {
    throw new Error('KITE_API_KEY is missing in .env.local')
  }
  if (!apiSecret) {
    throw new Error('KITE_API_SECRET is missing in .env.local')
  }

  const client = new KiteConnect({ api_key: apiKey })
  const session = await client.generateSession(requestToken, apiSecret)
  return session.access_token
}
