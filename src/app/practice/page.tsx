import type { Metadata } from 'next'
import PracticeList from '@/components/PracticeList'
import { PageHead } from '@/components/ui'
import { EXERCISES, PROJECTS } from '@/content/practice'
export const metadata: Metadata = { title: 'Practice', description: 'Exercises, debugging tasks, code reviews and guided multi-file projects, checked in your browser.' }
export default function Practice() { return (<div className="page"><PageHead eyebrow="Practice" title="Learn by doing" lede={`${EXERCISES.length} exercises and ${PROJECTS.length} guided projects. Write the code in the workbench, press Check, and the result tells you what failed and why. Nothing is graded or sent anywhere.`} /><PracticeList /></div>) }
