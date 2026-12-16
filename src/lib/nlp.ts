/* Text maths for the NLP/RAG labs: real tokenisation, TF-IDF and cosine similarity (no neural model). */
export const STOP = new Set('a an the is are was were to of and or in on for with by at it its this that be as from do how i my me you your can will'.split(' '))
export const tokenize = (t: string) => t.toLowerCase().match(/[a-z0-9]+/g) ?? []
export const content = (t: string) => tokenize(t).filter(w => !STOP.has(w))
export function tfidf(docs: string[][]) { const vocab = [...new Set(docs.flat())].sort(), n = docs.length, df = vocab.map(w => docs.filter(d => d.includes(w)).length), idf = df.map(d => Math.log((1 + n) / (1 + d)) + 1)
  const vec = (d: string[]) => { const v = vocab.map((w, i) => d.filter(x => x === w).length * idf[i]), nm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1; return v.map(x => x / nm) }; return { vocab, idf, vec } }
export const cosine = (a: number[], b: number[]) => { let s = 0, na = 0, nb = 0; a.forEach((x, i) => { s += x * b[i]; na += x * x; nb += b[i] * b[i] }); return na && nb ? s / Math.sqrt(na * nb) : 0 }
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s) }
export function chunk(text: string, size = 2): string[] { const s = text.split(/(?<=[.!?])\s+/).filter(Boolean), out: string[] = []; for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size).join(' ')); return out }
