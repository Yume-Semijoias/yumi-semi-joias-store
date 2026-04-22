// app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Yume Semijoias',
  description: 'Toda mulher merece se sentir incrível no dia a dia. Semijoias banhadas a ouro 18k.',
  openGraph: {
    title: 'Yume Semijoias',
    description: 'Semijoias banhadas a ouro 18k com design exclusivo.',
    locale: 'pt_BR',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
