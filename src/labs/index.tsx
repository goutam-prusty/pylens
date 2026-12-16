'use client'
import type { ComponentType } from 'react'
import { META, LAB_BY_ID as META_BY_ID } from './meta'
import { DescLab, NormalLab, CorrLab, ProbLab, SamplingLab, HTestLab } from './LabsStats'
import { GdLab, RegLab, ClfLab, KmeansLab, TreeLab, TsLab, NnLab } from './LabsMl'
import { NlpLab, CvLab, PipeLab } from './LabsAi'
type Comp = ComponentType<{ open: (id: string) => void }>
const C: Record<string, Comp> = { desc: DescLab, normal: NormalLab, corr: CorrLab, prob: ProbLab, sampling: SamplingLab, htest: HTestLab, gd: GdLab, reg: RegLab, clf: ClfLab, kmeans: KmeansLab, tree: TreeLab, ts: TsLab, nn: NnLab, cv: CvLab, nlp: NlpLab, pipe: PipeLab }
export const LABS = META.map(m => ({ ...m, C: C[m.id] }))
export const LAB_BY_ID = new Map(LABS.map(l => [l.id, l]))
export { META_BY_ID }
