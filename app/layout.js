import './globals.css'

export const metadata = {
  title: 'Best Star Meat - Voorraadbeheer',
  description: 'Voorraadplanning voor runderen',
}

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  )
}

