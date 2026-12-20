import type { Metadata } from 'next'
import ExampleList from '@/components/ExampleList'
import { PageHead } from '@/components/ui'
import { EXAMPLES } from '@/lib/examples'
export const metadata: Metadata = { title: 'Examples', description: 'Every runnable example in PyLens, filterable by area and level.' }
export default function Examples() { return (<div className="page"><PageHead eyebrow="Learn" title="Examples" lede={`${EXAMPLES.length} complete programs. Each one runs for real in your browser and can be stepped through.`} /><ExampleList /></div>) }
