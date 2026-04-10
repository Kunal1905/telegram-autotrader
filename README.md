# Telegram Auto-Trader (Next.js + GramJS + Zerodha)

A production-ready Telegram signal auto-trader that parses messages, applies risk checks, executes orders via Zerodha Kite Connect, and shows live logs in a Next.js dashboard.

**Stack:** Next.js 14 (App Router), TypeScript, GramJS (`telegram`), Kite Connect, SQLite (`better-sqlite3`).

## Prerequisites

- Node.js 18+
- A Zerodha account with Kite Connect developer API enabled (https://developers.kite.trade)
- Telegram account + API credentials from https://my.telegram.org

## Setup steps

1. Clone repo, run `npm install`
2. Copy `.env.local.example` to `.env.local`
3. Fill in `TG_API_ID`, `TG_API_HASH`, `TG_GROUP` from my.telegram.org
4. Fill in `KITE_API_KEY` and `KITE_API_SECRET` from the Kite developer dashboard
5. Run `npm run worker` — on first run it will prompt for phone number + OTP
6. Copy the printed SESSION string → paste as `TG_SESSION=` in `.env.local`
7. Open `http://localhost:3000/api/kite/login` in browser → login to Zerodha → access token is saved automatically
8. Restart everything with `npm run start:all`
9. Open dashboard at `http://localhost:3000/dashboard`

## Important notes

- Zerodha access tokens expire daily at midnight — you must re-run step 7 every morning before 9:15 AM
- For production, host on a VPS (DigitalOcean / Hetzner) and use `pm2` to keep processes alive
- `MAX_TRADES_PER_DAY` and `MAX_QUANTITY` in `.env.local` control risk
- Options symbol format: the parser outputs `NIFTY22500CE` — Zerodha requires the full expiry format like `NIFTY2541522500CE`. For now, manual mapping is required for options. A future improvement is to fetch the instrument list from Kite and do automatic lookup.
- All trades are logged to `trades.db` (SQLite) in the project root

## Signal formats the parser supports

**Equity formats:**

```
BUY RELIANCE ABOVE 2450
SL 2435
TARGET 2480 / 2500

SELL TCS @ 3800
SL 3820 TGT 3760

BUY HDFC AT 1650 SL 1635 TARGET 1680
```

**Options formats:**

```
BUY NIFTY 22500 CE ABOVE 120
SL 95
TARGET 160 / 185

SELL BANKNIFTY 48000 PE @ 200 SL 225 TGT 165/140

BUY NIFTY23DEC22500CE ABOVE 85 SL 65 TARGET 110
```
