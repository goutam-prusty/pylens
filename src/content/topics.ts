import type { Path, Topic } from './types'
const L = (...ids: string[]) => ids.map(example => ({ example }))

/** The map of Python. A topic is a place to learn (ordered lessons), look things up (reference) and practise (exercises). */
export const TOPICS: Topic[] = [
  { id: 'fundamentals', group: 'language', title: 'Fundamentals and syntax', summary: 'What a program is, how Python runs it line by line, and how to read what you wrote.',
    lessons: L('py-hello', 'py-env', 'py-input'), reference: ['variables-and-names', 'fn-print', 'fn-input', 'f-strings', 'virtual-environments'], practice: ['ex-greet', 'ex-count-evens'] },
  { id: 'types-operators', group: 'language', title: 'Variables, types, operators', summary: 'Numbers, text and booleans; how values are stored, converted and combined.',
    lessons: L('py-vars', 'py-convert', 'py-strings'), reference: ['truthiness', 'fn-conversions', 'fn-str-methods', 'fn-round-abs-divmod', 'slicing', 'err-typeerror', 'err-valueerror'], practice: ['ex-input-average', 'ex-to-hms'] },
  { id: 'control-flow', group: 'language', title: 'Conditions, loops and control flow', summary: 'Making decisions and repeating work: if, for, while, break and nested logic.',
    lessons: L('py-if', 'py-nested', 'py-for', 'py-while', 'py-nested-loops', 'py-debug'), reference: ['fn-range', 'fn-enumerate-zip', 'pat-guard-clauses', 'pat-ternary', 'pat-enumerate-not-range-len', 'err-indentationerror'], practice: ['ex-fizzbuzz', 'ex-sum-to', 'ex-leap-year', 'ex-collatz'] },
  { id: 'functions', group: 'language', title: 'Functions and recursion', summary: 'Naming a piece of work, passing values in and out, scope, and functions that call themselves.',
    lessons: L('py-func', 'py-scope', 'py-edge', 'py-recursion', 'py-fib', 'py-memo'), reference: ['scope-legb', 'args-kwargs', 'recursion', 'call-stack', 'fn-lambda', 'pat-mutable-default', 'err-unboundlocalerror', 'err-recursionerror'], practice: ['ex-add-item', 'ex-clamp', 'ex-make-tag', 'ex-memo-fib'] },
  { id: 'data-structures', group: 'language', title: 'Data structures', summary: 'Lists, tuples, sets, dictionaries and queues: choosing the shape that fits the problem.',
    lessons: L('py-lists', 'py-tuple-set', 'py-dict', 'py-comp', 'py-alias', 'py-mutable', 'py-stack-queue', 'py-collections'), reference: ['comprehensions', 'unpacking', 'hashing-dicts-sets', 'mutability', 'fn-list-methods', 'fn-dict-methods', 'lib-collections', 'pat-group-by', 'err-indexerror', 'err-keyerror'], practice: ['ex-word-counts', 'ex-remove-negatives', 'ex-group-anagrams', 'proj-expense-tracker'] },
  { id: 'algorithms', group: 'language', title: 'Algorithms and problem solving', summary: 'Searching, sorting, graphs and dynamic programming, with every step visible.',
    lessons: L('py-search', 'py-sorting', 'py-two-pointer', 'py-recursion', 'py-memo', 'py-bfs', 'py-dp'), reference: ['big-o', 'recursion', 'fn-sorted', 'pat-sort-key', 'pat-accumulate'], practice: ['ex-binary-search', 'ex-two-sum', 'ex-merge-intervals'] },
  { id: 'modules-imports', group: 'language', title: 'Modules, packages and imports', summary: 'Splitting code across files, importing it, and what this runtime can and cannot import.',
    lessons: L('py-modules', 'py-itertools'), reference: ['modules-imports', 'packages', 'virtual-environments', 'err-modulenotfounderror', 'err-importerror'], practice: ['ex-split-filename', 'proj-expense-tracker'],
    limits: 'The runtime is one fixed environment: you cannot pip install. The Ecosystem section lists exactly which libraries are bundled.' },
  { id: 'oop', group: 'language', title: 'Object-oriented programming', summary: 'Classes, instances, inheritance, special methods and dataclasses.',
    lessons: L('py-class', 'py-oop-inherit', 'py-dunder', 'py-dataclass'), reference: ['classes-instances', 'inheritance-mro', 'dunder-methods', 'lib-dataclasses', 'fn-repr-str', 'err-attributeerror'], practice: ['ex-stack-class', 'ex-vector'] },
  { id: 'exceptions-debugging', group: 'language', title: 'Exceptions and debugging', summary: 'Reading errors, handling them deliberately, and finding bugs by stepping through the program.',
    lessons: L('py-exceptions', 'py-mistake', 'py-debug', 'py-error-patterns'), reference: ['exceptions-flow', 'pat-eafp-lbyl', 'err-nameerror', 'err-syntaxerror', 'err-zerodivisionerror', 'err-assertionerror'], practice: ['ex-shadowed-max', 'ex-withdraw', 'ex-review-bare-except'] },
  { id: 'advanced-language', group: 'language', title: 'Iterators, generators, decorators and context managers', summary: 'The language features behind for loops, lazy pipelines, wrappers and the with statement.',
    lessons: L('py-iter-protocol', 'py-gen-basic', 'py-gen-pipeline', 'py-gen-send', 'py-closure-decorator', 'py-decorator-args', 'py-context-manager', 'py-typing'), reference: ['iterables-iterators', 'generators', 'closures', 'decorators', 'context-managers', 'type-hints', 'fn-iter-next', 'lib-contextlib', 'lib-functools', 'err-stopiteration'], practice: ['ex-chunked', 'ex-retry', 'ex-temp-attr', 'proj-generator-pipeline'] },
  { id: 'files-serialization', group: 'language', title: 'Files and serialization', summary: 'Reading and writing text, CSV and JSON, and keeping files closed and paths portable.',
    lessons: L('py-files', 'py-csv', 'py-json', 'py-pathlib-json-random', 'json-docs'), reference: ['fn-open', 'lib-pathlib', 'lib-json', 'lib-csv', 'pat-read-lines', 'err-filenotfounderror', 'err-jsondecodeerror', 'err-unicodedecodeerror'], practice: ['ex-review-notes-file', 'ex-json-report'],
    limits: 'Files live in an in-browser file system for the current tab. Upload data files in the workbench; nothing is stored on a server.' },
  { id: 'testing', group: 'engineering', title: 'Testing and software engineering', summary: 'Assertions, unit tests, type hints, logging and reviewing code you did not write.',
    lessons: L('py-typehints', 'py-tests-logging', 'py-unittest', 'py-ai-review'), reference: ['lib-unittest', 'type-hints', 'err-assertionerror'], practice: ['ex-slugify-tests', 'proj-text-stats'],
    limits: 'unittest and doctest run here; pytest runs here only through pytest.main() on files you create; its command line and plugins are not available.' },
  { id: 'concurrency-performance', group: 'engineering', title: 'Concurrency, async and performance', summary: 'How Python schedules work, what async/await really does, and how to measure speed honestly.',
    lessons: L('py-coroutines', 'py-asyncio-run', 'py-threads', 'py-perf', 'py-memo'), reference: ['gil-concurrency', 'async-await', 'lib-asyncio', 'big-o'], practice: ['ex-review-duplicates', 'ex-memo-fib'],
    limits: 'Threads cannot start and asyncio.run() is refused in the browser runtime. The lessons show the failures, then teach coroutines with a hand-written scheduler. Run real concurrent programs on your own machine.' },
  { id: 'stdlib', group: 'engineering', title: 'Standard library tour', summary: 'The batteries included: collections, itertools, dates, regular expressions and more.',
    lessons: L('py-collections', 'py-itertools', 'py-datetime-re', 'py-pathlib-json-random', 'py-http', 'py-env-secrets'), reference: ['lib-collections', 'lib-itertools', 'lib-re', 'lib-datetime', 'lib-random', 'lib-math', 'lib-statistics', 'lib-sqlite3'], practice: ['ex-days-until', 'ex-review-eval'],
    limits: 'There is no network access: HTTP lessons use prepared responses.' },
  { id: 'internals', group: 'engineering', title: 'Python internals', summary: 'Identity, references, bytecode and memory: what happens underneath your code.',
    lessons: L('py-identity', 'py-dis', 'py-alias', 'py-mutable'), reference: ['garbage-collection', 'fn-id', 'mutability', 'call-stack', 'hashing-dicts-sets'], practice: ['ex-grid-alias'] },
  { id: 'data-analysis', group: 'data', title: 'Data analysis and visualization', summary: 'NumPy arrays, pandas tables, SQL and charts for exploring real data.',
    lessons: L('np-arrays', 'np-vector', 'pd-basics', 'pd-groupby', 'pd-merge', 'pd-clean', 'pd-eda', 'kpi-business', 'sql-basics', 'sql-analytic', 'vz-charts', 'vz-heatmap'), reference: ['lib-statistics', 'lib-sqlite3'], practice: ['ex-revenue-by-region', 'ex-top-n', 'ex-zscore', 'proj-sales-pandas'] },
  { id: 'statistics', group: 'data', title: 'Statistics and probability', summary: 'Describing data, probability, sampling, intervals and tests, with interactive labs.',
    lessons: L('st-desc', 'st-freq', 'st-corr', 'st-prob', 'st-bayes', 'st-dist', 'st-sampling', 'st-ci', 'st-ttest', 'st-ab', 'st-linalg', 'st-gd'), reference: ['lib-statistics', 'lib-random'], practice: ['ex-summary-stats'] },
  { id: 'machine-learning', group: 'data', title: 'Machine learning foundations', summary: 'Models, evaluation and the workflow around them, using scikit-learn in the browser.',
    lessons: L('ml-workflow', 'ml-linreg', 'ml-logreg', 'ml-knn-tree', 'ml-kmeans', 'ml-cv-fit', 'ml-features', 'ml-ensembles', 'ml-xgb-lgbm', 'ml-tuning', 'ml-imbalance', 'ml-importance'), reference: [], practice: ['ex-scale-leakage'],
    limits: 'Small models on small data. Deep-learning frameworks (PyTorch, TensorFlow) are not available in the browser runtime.' },
]
export const TOPIC_BY_ID = new Map(TOPICS.map(t => [t.id, t]))

/** Suggested orders. None is required: every topic can be opened directly. */
export const PATHS: Path[] = [
  { id: 'python-from-zero', title: 'Python from zero', audience: 'You have never programmed, or want a solid base.', summary: 'The language, in the order that makes each idea easy.',
    steps: [['fundamentals', 'See a program run, line by line.'], ['types-operators', 'Work with numbers and text.'], ['control-flow', 'Make decisions and repeat work.'], ['functions', 'Package work you reuse.'], ['data-structures', 'Hold many values together.'], ['exceptions-debugging', 'Read errors and fix them.'], ['files-serialization', 'Use real files.'], ['oop', 'Model things with classes.']].map(([topic, why]) => ({ topic, why })) },
  { id: 'python-for-developers', title: 'Python for developers', audience: 'You can program in another language.', summary: 'Skip the basics; learn what is distinctive about Python.',
    steps: [['data-structures', 'Python’s built-in containers and comprehensions.'], ['advanced-language', 'Iterators, generators, decorators, context managers.'], ['oop', 'Data model, dunder methods, dataclasses.'], ['internals', 'Names, references, bytecode.'], ['testing', 'unittest, typing, review.'], ['concurrency-performance', 'What works in the browser, and why.']].map(([topic, why]) => ({ topic, why })) },
  { id: 'interview-algorithms', title: 'Algorithms and problem solving', audience: 'You are preparing for interviews or sharpening problem solving.', summary: 'Core techniques with every step visible.',
    steps: [['data-structures', 'Know your containers.'], ['functions', 'Recursion and memoization.'], ['algorithms', 'Search, sort, graphs, dynamic programming.'], ['internals', 'Cost and identity.']].map(([topic, why]) => ({ topic, why })) },
  { id: 'data-analysis-path', title: 'Data analysis with Python', audience: 'You work with data, or want to.', summary: 'From Python basics to tables, statistics and charts.',
    steps: [['control-flow', 'Just enough Python.'], ['data-structures', 'Lists and dictionaries underlie everything.'], ['data-analysis', 'NumPy, pandas, SQL, charts.'], ['statistics', 'Describe and test.']].map(([topic, why]) => ({ topic, why })) },
  { id: 'ml-foundations-path', title: 'Machine learning foundations', audience: 'You know basic Python and want to understand models.', summary: 'The workflow, the models and how to evaluate them honestly.',
    steps: [['data-analysis', 'Prepare data.'], ['statistics', 'Understand uncertainty.'], ['machine-learning', 'Train, evaluate, improve.']].map(([topic, why]) => ({ topic, why })) },
]
export const PATH_BY_ID = new Map(PATHS.map(p => [p.id, p]))
