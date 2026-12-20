import type { Metadata } from 'next'
import ReferenceList from '@/components/ReferenceList'
import { PageHead } from '@/components/ui'
import { REFERENCE } from '@/content/reference'
export const metadata: Metadata = { title: 'Reference', description: 'Python concepts, built-in functions, standard library, common patterns and error explanations.' }
export default function Reference() { return (<div className="page"><PageHead eyebrow="Reference" title="Python reference" lede={`${REFERENCE.length} entries: concepts, built-ins, the standard library, idioms and what each common error means. Snippets run in the workbench.`} /><ReferenceList /></div>) }
