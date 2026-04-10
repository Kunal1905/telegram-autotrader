import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Auto-trader',
  description: 'Telegram signal auto-trader for Zerodha'
}

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <style jsx global>{`
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }

          body {
            font-family: system-ui, sans-serif;
            background: #fafafa;
            color: #111;
          }
        `}</style>
      </body>
    </html>
  )
}
