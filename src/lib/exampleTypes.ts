export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Focus = 'python' | 'data' | 'stats' | 'ml' | 'ai'
/** A runnable teaching program. Every example is executed by the real Python runtime in the test suite. */
export interface Example {
  id: string; title: string; desc: string; level: Level; concepts: string[]; focus: Focus; code: string
  datasets?: string[]; inputs?: string[]; expectError?: string; note?: string; usecase?: string
}
export const E = (id: string, title: string, desc: string, level: Level, focus: Focus, concepts: string[], code: string, o: Partial<Example> = {}): Example =>
  ({ id, title, desc, level, focus, concepts, code: code.replace(/^\n/, ''), ...o })
