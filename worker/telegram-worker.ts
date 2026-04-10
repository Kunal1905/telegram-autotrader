import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

import { TelegramClient } from 'telegram'
import { StringSession } from 'telegram/sessions'
import { NewMessage } from 'telegram/events'
import { parseSignal } from '../src/lib/parser'
import { executeTrade } from '../src/lib/trader'

function logWithTime(message: string): void {
  console.log(`[${new Date().toISOString()}] ${message}`)
}

async function startWorker(): Promise<void> {
  const apiId = Number(process.env.TG_API_ID)
  const apiHash = process.env.TG_API_HASH
  const group = process.env.TG_GROUP

  if (!apiId || Number.isNaN(apiId)) {
    throw new Error('TG_API_ID is missing or invalid in .env.local')
  }
  if (!apiHash) {
    throw new Error('TG_API_HASH is missing in .env.local')
  }
  if (!group) {
    throw new Error('TG_GROUP is missing in .env.local')
  }

  const sessionString = process.env.TG_SESSION ?? ''
  const stringSession = new StringSession(sessionString)

  const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 10
  })

  if (sessionString) {
    await client.connect()
  } else {
    await client.start({
      phoneNumber: async () => {
        process.stdout.write('Phone number: ')
        return await readLine()
      },
      phoneCode: async () => {
        process.stdout.write('Enter OTP: ')
        return await readLine()
      },
      password: async () => {
        process.stdout.write('Two-factor password (if enabled): ')
        return await readLine()
      },
      onError: err => {
        logWithTime(`Telegram login error: ${String(err)}`)
      }
    })

    console.log('SESSION STRING:', client.session.save())
    console.log('Save this as TG_SESSION in .env.local and restart the worker.')
  }

  client.addEventHandler(
    async event => {
      try {
        const messageText = event.message?.message
        if (!messageText) {
          logWithTime('Received non-text message')
          return
        }

        logWithTime(`Message: ${messageText}`)

        const signal = parseSignal(messageText)
        if (!signal) {
          logWithTime('[SKIP] No valid signal pattern found')
          return
        }

        logWithTime(`Parsed signal: ${JSON.stringify(signal)}`)
        await executeTrade(signal)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        logWithTime(`Handler error: ${message}`)
      }
    },
    new NewMessage({ chats: [group] })
  )

  logWithTime(`Worker running. Listening to: ${group}`)
  await client.run()
}

process.on('unhandledRejection', err => {
  logWithTime(`Unhandled rejection: ${String(err)}`)
})

process.on('uncaughtException', err => {
  logWithTime(`Uncaught exception: ${String(err)}`)
})

startWorker().catch(err => {
  const message = err instanceof Error ? err.message : String(err)
  logWithTime(`Startup error: ${message}`)
})

function readLine(): Promise<string> {
  return new Promise(resolve => {
    process.stdin.once('data', d => resolve(d.toString().trim()))
  })
}
