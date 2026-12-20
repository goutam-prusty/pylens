/** Content model for PyLens. Everything the product teaches or documents is data conforming to these types,
 *  so a new topic, reference entry, exercise, project or domain is added by adding a record — never by editing UI code.
 *  tests/content.test.ts checks every cross reference; tests/run_content.mjs runs every snippet in the real runtime. */

/** How much PyLens can really do for something today. Shown to users exactly as written; never marketing. */
export type Support = 'ready' | 'partial' | 'planned'

export type Level = 'beginner' | 'intermediate' | 'advanced'

/** One of the 14 areas of "Learn Python". Lessons are runnable examples from src/lib/examples*.ts. */
export type TopicGroup = 'language' | 'engineering' | 'data'
export interface Topic {
  id: string
  group: TopicGroup                    // language: the language itself · engineering: working practices · data: data, statistics and ML foundations
  title: string
  summary: string                      // one or two sentences, plain language
  lessons: { example: string; note?: string }[]   // ordered; `example` is an Example id
  reference: string[]                  // RefEntry ids worth reading with this topic
  practice: string[]                   // Exercise / Project ids
  /** Set only for what is honestly missing or limited (e.g. "threads cannot run in the browser runtime"). */
  limits?: string
}

/** An ordered way through the topics for a particular goal. Paths are suggestions; every topic is also reachable directly. */
export interface Path {
  id: string
  title: string
  audience: string                     // who it is for, one sentence
  summary: string
  steps: { topic: string; why: string }[]
}

export type RefKind = 'concept' | 'builtin' | 'stdlib' | 'pattern' | 'error' | 'library'
export interface RefEntry {
  id: string                           // url-safe, unique
  kind: RefKind
  title: string                        // e.g. "enumerate()", "TypeError", "Generators"
  summary: string                      // 1–3 sentences, plain and accurate
  body?: string[]                      // optional extra paragraphs
  /** A short runnable snippet. For kind 'error' this is the BROKEN code and `expectError` names the exception it raises. */
  snippet?: string
  expectError?: string
  /** For kind 'error': the corrected version of `snippet` (must run without error). */
  fixed?: string
  /** Causes and fixes for kind 'error', most common first. */
  causes?: string[]
  example?: string                     // an Example id to open in the workbench
  related?: string[]                   // RefEntry ids
  topic?: string                       // Topic id
  keywords?: string[]                  // extra search terms
}

export type ExerciseKind = 'exercise' | 'challenge' | 'debug' | 'review'
export interface Exercise {
  id: string
  title: string
  kind: ExerciseKind
  level: Level
  topic: string                        // Topic id
  prompt: string                       // what to do, plain language; may contain `code`
  starter: string                      // code the learner starts from (debug/review: the faulty code)
  /** Python that checks the learner's program. It runs AFTER their code in the same namespace and must `assert` with
   *  helpful messages, e.g.  assert add(2, 3) == 5, "add(2, 3) should be 5". Never prints. */
  check: string
  solution: string                     // a correct program; `solution + check` must pass, `starter + check` must fail
  hints: string[]                      // progressive, last one is nearly the answer
  inputs?: string[]                    // canned input() answers used when checking
  /** Explains why the solution works / what the faulty code did wrong. Shown after the learner passes or gives up. */
  explanation: string
}

export interface ProjectFile { name: string; text: string }
export interface Project {
  id: string
  title: string
  level: Level
  topic: string
  summary: string
  outcome: string                      // what the learner has at the end
  files: ProjectFile[]                 // opened together in the workbench; `main` is the file that is run
  main: string
  data?: string[]                      // bundled dataset names (public/datasets) the project needs
  steps: { title: string; text: string; exercise?: string; example?: string }[]
}

export type PkgStatus = 'works' | 'partial' | 'unavailable'
export interface Pkg { name: string; status: PkgStatus; note: string; import?: string }
/** A practical area of Python. `packages` is verified against the real runtime by tests/check_packages.mjs. */
export interface Domain {
  id: string
  title: string
  summary: string
  support: Support
  packages: Pkg[]
  examples: string[]                   // Example ids
  labs: string[]                       // Lab ids
  reference: string[]
  practice: string[]
  /** What this area honestly cannot do in the browser, and what to use instead. */
  limits: string
  next: string                         // what would be added next (a statement of direction, not a promise of a date)
}
