import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { META, LAB_BY_ID } from '@/labs/meta'
import LabView from '@/components/LabView'
import { Crumbs } from '@/components/ui'
export const dynamicParams = false
export const generateStaticParams = () => META.map(l => ({ id: l.id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const l = LAB_BY_ID.get((await params).id); return { title: l?.title, description: l?.simple } }
export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id, l = LAB_BY_ID.get(id); if (!l) notFound()
  return (<div className="page"><Crumbs items={[{ href: '/learn', label: 'Learn' }, { href: '/labs', label: 'Interactive labs' }, { label: l.title }]} /><LabView id={id} /></div>)
}
