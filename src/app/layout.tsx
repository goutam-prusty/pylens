import './globals.css'
import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'PyLens — see how a Python program runs', description: 'Step-by-step Python execution visualizer for teaching.' }
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en" className="dark"><body>{children}</body></html> }
