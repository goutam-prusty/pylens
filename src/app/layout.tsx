import './globals.css'
import './shell.css'
import type { Metadata, Viewport } from 'next'
import Providers from '@/components/Providers'
import Shell from '@/components/Shell'
import { THEME_SCRIPT } from '@/lib/settings'
export const metadata: Metadata = { title: { default: 'PyLens: learn, explore and work with Python', template: '%s · PyLens' }, description: 'Run Python in your browser, step through it line by line, and learn the language and its ecosystem. Your code never leaves your machine.' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'light dark' }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
    <body><Providers><Shell>{children}</Shell></Providers></body></html>)
}
