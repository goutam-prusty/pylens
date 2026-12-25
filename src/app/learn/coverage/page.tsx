import type { Metadata } from 'next'
import Coverage from '@/components/Coverage'
import { Crumbs, PageHead } from '@/components/ui'
export const metadata: Metadata = { title: 'Syllabus coverage', description: 'How published data and AI course syllabi map onto PyLens, and where support is only conceptual.' }
export default function CoveragePage() {
  return (<div className="page"><Crumbs items={[{ href: '/learn', label: 'Learn' }, { label: 'Syllabus coverage' }]} /><PageHead title="Syllabus coverage" lede="For instructors and course designers. Pick a syllabus and see, topic by topic, what PyLens can really do today: run it, visualise it, simulate it, or only explain it." /><div style={{ marginTop: 24 }}><Coverage /></div></div>)
}
