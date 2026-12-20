import { E, type Example } from './exampleTypes'
const R = String.raw
/** Python language and ecosystem lessons beyond the foundation set (see examples.ts). Every example runs in the real runtime in tests/run_examples.mjs. */
export const LANG: Example[] = [
E('py-gen-basic', 'Generators: yield and resume', 'Watch a generator pause at each yield, resume on the next request, and finally run out of values.', 'beginner', 'python', ['generator', 'yield', 'next()', 'StopIteration'], R`
def countdown(n):
    print("start")
    while n > 0:
        yield n          # pause here and hand n to the caller
        n -= 1
    print("finished")

gen = countdown(3)       # nothing runs yet
print(next(gen))
print(next(gen))
print(next(gen))
try:
    next(gen)            # the body ends: StopIteration
except StopIteration:
    print("exhausted")
print(list(countdown(2)))`, { usecase: 'Reading a huge file or stream one item at a time.' }),
E('py-gen-pipeline', 'Generator expressions and yield from', 'Chain lazy steps together without building big lists, and delegate to another generator with yield from.', 'intermediate', 'python', ['generator expression', 'lazy evaluation', 'yield from', 'pipeline'], R`
def numbers():
    yield from range(1, 6)        # delegate to another iterable
    yield from [10, 20]

squares = (n * n for n in numbers())        # lazy: nothing computed yet
big = (s for s in squares if s > 10)
print(type(big).__name__)
print(list(big))
print(sum(n for n in numbers()))
print(list(big))                  # already used up: empty`, { usecase: 'Processing log lines or rows as a stream.' }),
E('py-gen-send', 'Generators: send, throw and close', 'Talk to a running generator: send it values, throw an exception into it, and close it early.', 'advanced', 'python', ['send()', 'throw()', 'close()', 'coroutine'], R`
def running_average():
    total = 0
    count = 0
    average = None
    try:
        while True:
            value = yield average     # receive a value from send()
            total += value
            count += 1
            average = total / count
    except ValueError:
        print("got ValueError, resetting")
        yield "reset"
    finally:
        print("cleaning up")

avg = running_average()
next(avg)                  # run to the first yield
print(avg.send(10))
print(avg.send(20))
print(avg.throw(ValueError))
avg.close()                # triggers finally
print("closed")`),
E('py-iter-protocol', 'The iterator protocol', 'Build your own iterator with __iter__ and __next__, then see what a for loop really does.', 'intermediate', 'python', ['__iter__', '__next__', 'iterator', 'for loop'], R`
class Countdown:
    def __init__(self, start):
        self.current = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

for n in Countdown(3):
    print("for loop got", n)

# The same loop written by hand:
it = iter([10, 20])
while True:
    try:
        item = next(it)
    except StopIteration:
        break
    print("manual loop got", item)`),
E('py-itertools', 'itertools basics', 'Combine, slice and group iterables with the standard library’s iterator toolkit.', 'intermediate', 'python', ['itertools', 'islice', 'chain', 'product', 'groupby'], R`
from itertools import count, islice, chain, product, groupby, accumulate

print(list(islice(count(5), 4)))              # first 4 of an endless counter
print(list(chain("ab", [1, 2])))
print(list(product("xy", [1, 2])))
print(list(accumulate([1, 2, 3, 4])))
words = ["apple", "avocado", "banana", "blueberry", "cherry"]
for letter, group in groupby(words, key=lambda w: w[0]):
    print(letter, list(group))`),
E('py-closure-decorator', 'Closures and decorators', 'A function that remembers its surroundings, and a decorator that wraps another function to add behaviour.', 'intermediate', 'python', ['closure', 'decorator', 'functools.wraps', 'wrapper'], R`
from functools import wraps

def make_counter():
    count = 0
    def increment():
        nonlocal count      # the closure remembers count
        count += 1
        return count
    return increment

c = make_counter()
print(c(), c(), c())

def logged(func):
    @wraps(func)            # keep the original name and docstring
    def wrapper(*args, **kwargs):
        print("calling", func.__name__, args)
        result = func(*args, **kwargs)
        print("returned", result)
        return result
    return wrapper

@logged
def add(a, b):
    """Add two numbers."""
    return a + b

add(2, 3)
print(add.__name__, "-", add.__doc__)`, { usecase: 'Logging, timing or access checks around many functions.' }),
E('py-decorator-args', 'Decorators with arguments', 'A decorator factory: repeat a function N times and retry on failure.', 'advanced', 'python', ['decorator factory', 'nested functions', 'retry', 'higher-order function'], R`
from functools import wraps

def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = None
            for _ in range(times):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator

@repeat(times=3)
def hello(name):
    print("Hello,", name)

hello("Asha")

attempts = {"n": 0}
def retry(max_tries):
    def decorator(func):
        @wraps(func)
        def wrapper(*args):
            for attempt in range(1, max_tries + 1):
                try:
                    return func(*args)
                except ConnectionError as e:
                    print("attempt", attempt, "failed:", e)
            return "gave up"
        return wrapper
    return decorator

@retry(max_tries=3)
def flaky():
    attempts["n"] += 1
    if attempts["n"] < 3:
        raise ConnectionError("network down")
    return "ok"

print(flaky())`),
E('py-context-manager', 'Context managers', 'Use with to guarantee cleanup, written both as a class and with contextlib, including what happens when an error occurs.', 'intermediate', 'python', ['with', '__enter__', '__exit__', 'contextlib.contextmanager'], R`
from contextlib import contextmanager

class Resource:
    def __init__(self, name):
        self.name = name
    def __enter__(self):
        print("open", self.name)
        return self
    def __exit__(self, exc_type, exc, tb):
        print("close", self.name, "| error:", exc_type.__name__ if exc_type else None)
        return True            # swallow the exception

with Resource("db") as r:
    print("using", r.name)
    raise ValueError("boom")
print("program continues")

@contextmanager
def section(title):
    print("<", title)
    try:
        yield
    finally:
        print(">", title)

with section("work"):
    print("inside")`, { usecase: 'Files, locks, database transactions and temporary settings.' }),
E('py-oop-inherit', 'Inheritance and polymorphism', 'Subclasses reuse a parent with super() and override methods so the same call behaves differently.', 'intermediate', 'python', ['inheritance', 'super()', 'override', 'polymorphism'], R`
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return "..."
    def describe(self):
        return f"{self.name} says {self.speak()}"

class Dog(Animal):
    def speak(self):
        return "Woof"

class Puppy(Dog):
    def __init__(self, name, age):
        super().__init__(name)       # run the parent's setup
        self.age = age
    def speak(self):
        return super().speak() + "!"

for pet in [Animal("Thing"), Dog("Rex"), Puppy("Bit", 1)]:
    print(pet.describe())
print(isinstance(Puppy("a", 1), Animal), [c.__name__ for c in Puppy.__mro__])`),
E('py-dunder', 'Dunder methods, properties and class methods', 'Make your own type print nicely, compare and sort, validate with @property, and build objects with @classmethod.', 'intermediate', 'python', ['__repr__', '__eq__', '__lt__', '@property', '@classmethod', '@staticmethod'], R`
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius
    @property
    def fahrenheit(self):
        return self.celsius * 9 / 5 + 32
    @classmethod
    def from_fahrenheit(cls, f):
        return cls((f - 32) * 5 / 9)
    @staticmethod
    def is_valid(c):
        return c >= -273.15
    def __repr__(self):
        return f"Temperature({self.celsius})"
    def __eq__(self, other):
        return self.celsius == other.celsius
    def __lt__(self, other):
        return self.celsius < other.celsius

t = Temperature(100)
print(t, t.fahrenheit)
print(Temperature.from_fahrenheit(212) == t)
print(sorted([Temperature(30), Temperature(-5), Temperature(12)]))
print(Temperature.is_valid(-300))`),
E('py-dataclass', 'Dataclasses', 'Let @dataclass write __init__, __repr__ and __eq__ for you, with defaults and a frozen variant.', 'intermediate', 'python', ['dataclass', 'defaults', 'frozen', 'field'], R`
from dataclasses import dataclass, field, asdict

@dataclass
class Student:
    name: str
    grade: int = 1
    scores: list = field(default_factory=list)
    def average(self):
        return sum(self.scores) / len(self.scores) if self.scores else 0

s = Student("Asha", scores=[80, 90])
print(s)
print(s.average(), s == Student("Asha", scores=[80, 90]))
print(asdict(s))

@dataclass(frozen=True)
class Point:
    x: int
    y: int

p = Point(1, 2)
try:
    p.x = 5
except Exception as e:
    print(type(e).__name__)`, { usecase: 'Plain data records without boilerplate.' }),
E('py-stack-queue', 'Stack and queue', 'Last-in-first-out and first-in-first-out containers built from a list and collections.deque.', 'beginner', 'python', ['stack', 'queue', 'deque', 'LIFO / FIFO'], R`
from collections import deque

stack = []
for ch in "abc":
    stack.append(ch)           # push
print("stack:", stack, "pop ->", stack.pop(), stack)

queue = deque()
for name in ["Asha", "Ben", "Chen"]:
    queue.append(name)         # enqueue
print("queue:", list(queue), "serve ->", queue.popleft(), list(queue))

def balanced(text):
    pairs = {")": "(", "]": "["}
    st = []
    for ch in text:
        if ch in "([":
            st.append(ch)
        elif ch in pairs:
            if not st or st.pop() != pairs[ch]:
                return False
    return not st

print(balanced("([])"), balanced("(]"))`),
E('py-search', 'Linear and binary search', 'Count the steps two searches need on a sorted list: one by one versus halving the range.', 'beginner', 'python', ['linear search', 'binary search', 'sorted data', 'steps'], R`
def linear(items, target):
    steps = 0
    for i, v in enumerate(items):
        steps += 1
        if v == target:
            return i, steps
    return -1, steps

def binary(items, target):
    lo, hi, steps = 0, len(items) - 1, 0
    while lo <= hi:
        steps += 1
        mid = (lo + hi) // 2
        if items[mid] == target:
            return mid, steps
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, steps

data = list(range(0, 64, 2))    # 32 sorted numbers
print("linear:", linear(data, 58))
print("binary:", binary(data, 58))
print("missing:", binary(data, 7))`),
E('py-sorting', 'Sorting algorithms', 'Bubble, insertion and merge sort side by side on the same small list.', 'intermediate', 'python', ['bubble sort', 'insertion sort', 'merge sort', 'divide and conquer'], R`
def bubble(a):
    a = a[:]
    for i in range(len(a)):
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
    return a

def insertion(a):
    a = a[:]
    for i in range(1, len(a)):
        key, j = a[i], i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
    return a

def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out = []
    while left and right:
        out.append(left.pop(0) if left[0] <= right[0] else right.pop(0))
    return out + left + right

data = [5, 2, 9, 1, 7, 3]
print(bubble(data), insertion(data), merge_sort(data), sorted(data))`),
E('py-memo', 'Recursion with memoization', 'Cache results so a recursive function stops repeating work, by hand and with functools.lru_cache.', 'intermediate', 'python', ['recursion', 'memoization', 'lru_cache', 'cache'], R`
from functools import lru_cache

calls = 0
def slow_fib(n):
    global calls
    calls += 1
    return n if n < 2 else slow_fib(n - 1) + slow_fib(n - 2)

print(slow_fib(9), "calls:", calls)

memo = {}
fast_calls = 0
def fib(n):
    global fast_calls
    fast_calls += 1
    if n in memo:
        return memo[n]
    memo[n] = n if n < 2 else fib(n - 1) + fib(n - 2)
    return memo[n]

print(fib(9), "calls:", fast_calls)

@lru_cache(maxsize=None)
def fib2(n):
    return n if n < 2 else fib2(n - 1) + fib2(n - 2)

print(fib2(30), fib2.cache_info().hits, fib2.cache_info().misses)`),
E('py-bfs', 'Breadth-first search on a graph', 'Explore a small graph level by level with a queue and find the shortest path.', 'intermediate', 'python', ['graph', 'BFS', 'queue', 'shortest path'], R`
from collections import deque

graph = {
    "A": ["B", "C"],
    "B": ["D"],
    "C": ["D", "E"],
    "D": ["F"],
    "E": ["F"],
    "F": [],
}

def shortest_path(start, goal):
    queue = deque([[start]])
    seen = {start}
    while queue:
        path = queue.popleft()
        node = path[-1]
        if node == goal:
            return path
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)
                queue.append(path + [nxt])
    return None

print(shortest_path("A", "F"))
print(shortest_path("F", "A"))`, { usecase: 'Routes, social networks, dependency graphs.' }),
E('py-dp', 'Dynamic programming: coin change', 'Fill a table of best answers for smaller amounts to find the fewest coins, then rebuild which coins were used.', 'advanced', 'python', ['dynamic programming', 'table', 'optimal substructure', 'coin change'], R`
def min_coins(coins, amount):
    best = [0] + [None] * amount          # best[a] = fewest coins for a
    choice = [0] * (amount + 1)
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and best[a - c] is not None:
                if best[a] is None or best[a - c] + 1 < best[a]:
                    best[a] = best[a - c] + 1
                    choice[a] = c
    if best[amount] is None:
        return None, []
    used, a = [], amount
    while a > 0:
        used.append(choice[a])
        a -= choice[a]
    return best[amount], used

print(min_coins([1, 5, 6], 11))    # 6 + 5
print(min_coins([1, 3, 4], 6))     # greedy 4+1+1 = 3, best is 3+3
print(min_coins([5, 7], 3))`),
E('py-two-pointer', 'Two pointers and sliding window', 'Two classic linear-time patterns: a pair with a target sum in a sorted list, and the best window of k items.', 'intermediate', 'python', ['two pointers', 'sliding window', 'O(n)', 'array'], R`
def pair_with_sum(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return nums[left], nums[right]
        if s < target:
            left += 1
        else:
            right -= 1
    return None

print(pair_with_sum([1, 3, 4, 6, 8, 11], 10))

def best_window(nums, k):
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]    # slide: add new, drop old
        best = max(best, window)
    return best

print(best_window([2, 1, 5, 1, 3, 2, 9, 1], 3))`),
E('py-collections', 'collections: Counter, defaultdict, namedtuple', 'Three standard-library containers that replace common hand-written loops.', 'intermediate', 'python', ['Counter', 'defaultdict', 'namedtuple', 'collections'], R`
from collections import Counter, defaultdict, namedtuple

text = "the cat and the hat and the bat"
counts = Counter(text.split())
print(counts.most_common(2))

by_length = defaultdict(list)
for w in text.split():
    by_length[len(w)].append(w)
print(dict(by_length))

Point = namedtuple("Point", ["x", "y"])
p = Point(3, 4)
print(p, p.x + p.y, p._asdict())`),
E('py-datetime-re', 'datetime and regular expressions', 'Do date arithmetic with fixed dates and pull structured data out of text with re.', 'intermediate', 'python', ['datetime', 'timedelta', 're', 'groups'], R`
import re
from datetime import date, datetime, timedelta

d = date(2024, 2, 28)
print(d + timedelta(days=2), d.strftime("%A %d %B %Y"))
print((date(2025, 1, 1) - d).days, "days later")
print(datetime.strptime("2024-03-05 14:30", "%Y-%m-%d %H:%M").hour)

log = "alice@example.com sent 3 files on 2024-05-17; bob@test.org sent 12 on 2024-05-18"
print(re.findall(r"[\w.]+@[\w.]+", log))
for m in re.finditer(r"(\d{4})-(\d{2})-(\d{2})", log):
    print("year", m.group(1), "month", m.group(2))
print(re.sub(r"\d+", "#", "a1b22c333"))`),
E('py-pathlib-json-random', 'pathlib, json and seeded random', 'Write and read files in the in-browser file system with pathlib, round-trip data through JSON, and get repeatable randomness with a seed.', 'intermediate', 'python', ['pathlib', 'json', 'random.seed', 'round trip'], R`
import json, random
from pathlib import Path

folder = Path("demo_data")
folder.mkdir(exist_ok=True)
file = folder / "settings.json"
settings = {"name": "PyLens", "tags": ["python", "browser"], "version": 3}
file.write_text(json.dumps(settings, indent=2))
print(file.name, file.suffix, file.exists(), file.stat().st_size > 0)
loaded = json.loads(file.read_text())
print(loaded == settings, loaded["tags"])
print(sorted(p.name for p in folder.iterdir()))

random.seed(42)
print([random.randint(1, 6) for _ in range(5)])
random.seed(42)
print([random.randint(1, 6) for _ in range(5)])    # same seed, same numbers`),
E('py-coroutines', 'async / await by hand: a tiny scheduler', 'See what await really does: coroutines pause at await, and a small round-robin scheduler resumes them in turn so two workers interleave.', 'advanced', 'python', ['async def', 'await', 'coroutine', 'cooperative scheduling'], R`
from collections import deque

class Tick:
    # Awaiting this pauses the coroutine for one scheduler round.
    def __await__(self):
        yield

async def worker(name, steps):
    for i in range(1, steps + 1):
        print(name, "step", i)
        await Tick()                 # hand control back to the scheduler
    return name + " finished"

def run_all(coros):
    ready = deque(coros)
    results = []
    while ready:
        task = ready.popleft()
        try:
            task.send(None)          # run until the next await
            ready.append(task)
        except StopIteration as done:
            results.append(done.value)
    return results

print(run_all([worker("A", 3), worker("B", 2)]))`, { note: 'This is the idea behind asyncio’s event loop. The real asyncio loop cannot be run to completion from a program here: see the next example.', usecase: 'Understanding how asyncio, web servers and GUI frameworks juggle many tasks.' }),
E('py-asyncio-run', 'asyncio.run in the browser (and why it fails)', 'Calling asyncio.run raises RuntimeError because the browser page already runs an event loop. Shows the error and what to do instead.', 'advanced', 'python', ['asyncio', 'event loop', 'RuntimeError', 'async / await'], R`
import asyncio

async def greet():
    await asyncio.sleep(0)
    return "hello"

coro = greet()
print("coroutine object:", type(coro).__name__)
# In a normal script asyncio.run(coro) is the entry point. In the browser the
# page's event loop is already running, so it refuses to start a second one.
print(asyncio.run(coro))`, { expectError: 'RuntimeError', note: 'Found while testing: asyncio.run raises RuntimeError, run_until_complete does not block, and top-level await is a SyntaxError here. Use a normal Python install for asyncio programs, or see the by-hand scheduler example.' }),
E('py-threads', 'Threads in the browser (and why this fails)', 'Try to start a thread. Pyodide runs in a single browser thread, so start() raises RuntimeError; the example shows the error and the alternatives.', 'advanced', 'python', ['threading', 'RuntimeError', 'asyncio', 'Web Workers'], R`
import threading

def work():
    print("working in a thread")

t = threading.Thread(target=work)
print("created thread object:", t.name.startswith("Thread"))
# WebAssembly Python has no OS threads: start() cannot create one.
# Use asyncio for waiting, or run separate Python workers in the browser.
t.start()
print("never printed")`, { expectError: 'RuntimeError', note: 'Expected: can’t start new thread. For I/O concurrency use asyncio (see the asyncio example).' }),
E('py-perf', 'Measuring performance: list vs set', 'Compare membership tests in a list and a set and a quadratic against a linear approach, printing only which is faster.', 'intermediate', 'python', ['timeit', 'perf_counter', 'O(n) vs O(1)', 'big-O'], R`
import timeit

items = list(range(500))
as_set = set(items)
t_list = timeit.timeit(lambda: 499 in items, number=20)
t_set = timeit.timeit(lambda: 499 in as_set, number=20)
print("set lookup faster:", t_set < t_list)

def has_duplicate_slow(xs):
    for i in range(len(xs)):
        for j in range(i + 1, len(xs)):
            if xs[i] == xs[j]:
                return True
    return False

def has_duplicate_fast(xs):
    return len(set(xs)) != len(xs)

data = list(range(12))
t1 = timeit.timeit(lambda: has_duplicate_slow(data), number=2)
t2 = timeit.timeit(lambda: has_duplicate_fast(data), number=2)
print("O(n) beats O(n^2):", t2 < t1)`, { note: 'Raw timings depend on your machine, so only comparisons are printed.' }),
E('py-dis', 'Looking at bytecode with dis', 'Disassemble a tiny function to see the instructions CPython runs.', 'advanced', 'python', ['bytecode', 'dis', 'CPython', 'code object'], R`
import dis

def add_one(x):
    return x + 1

code = add_one.__code__
print(code.co_varnames, code.co_consts)
names = [ins.opname for ins in dis.get_instructions(add_one)]
print(names)
print("BINARY_OP" in names or "BINARY_ADD" in names)
dis.dis(add_one)`),
E('py-identity', 'Identity, interning and reference counts', 'Tell == from is, meet the small-int cache and string interning, and peek at reference counts and the garbage collector.', 'advanced', 'python', ['is vs ==', 'id()', 'sys.getrefcount', 'gc'], R`
import sys, gc

a = [1, 2]
b = [1, 2]
c = a
print(a == b, a is b, a is c, id(a) == id(c))

x, y = 100, 100
print(x is y)                 # small ints are cached
s1 = sys.intern("hello world")
s2 = sys.intern("hello world")
print(s1 is s2)               # interned strings are shared

obj = object()
before = sys.getrefcount(obj)
alias = obj
print(sys.getrefcount(obj) - before)

class Node:
    pass
n1, n2 = Node(), Node()
n1.other, n2.other = n2, n1   # a reference cycle
del n1, n2
print(gc.collect() > 0)`),
E('py-error-patterns', 'Error-handling patterns', 'A custom exception hierarchy, raise ... from to keep the cause, and else / finally clauses.', 'intermediate', 'python', ['custom exceptions', 'raise from', 'else', 'finally'], R`
class AppError(Exception):
    pass

class ConfigError(AppError):
    pass

def load(value):
    try:
        return int(value)
    except ValueError as e:
        raise ConfigError(f"bad setting: {value!r}") from e

for raw in ["8", "eight"]:
    try:
        result = load(raw)
    except AppError as err:
        print("caught", type(err).__name__, "| cause:", type(err.__cause__).__name__)
    else:
        print("loaded", result)
    finally:
        print("checked", raw)`),
E('py-typing', 'Type hints, Protocol and TypedDict', 'Describe shapes of data and behaviour with annotations that tools can check, while Python still runs the code normally.', 'intermediate', 'python', ['typing', 'Protocol', 'TypedDict', 'Optional'], R`
from typing import Protocol, TypedDict, Optional

class Movie(TypedDict):
    title: str
    year: int

class Speaker(Protocol):
    def speak(self) -> str: ...

class Duck:
    def speak(self) -> str:
        return "Quack"

class Robot:
    def speak(self) -> str:
        return "Beep"

def greet(s: Speaker) -> str:       # any object with speak() fits
    return s.speak()

def find(movies: list[Movie], year: int) -> Optional[Movie]:
    for m in movies:
        if m["year"] == year:
            return m
    return None

films: list[Movie] = [{"title": "Alien", "year": 1979}, {"title": "Heat", "year": 1995}]
print(greet(Duck()), greet(Robot()))
print(find(films, 1995), find(films, 2000))
print(find.__annotations__["year"], Movie.__annotations__)`),
E('py-unittest', 'Testing with unittest and assert', 'Write small tests, run them in the browser with unittest, and see a deliberately failing one reported.', 'intermediate', 'python', ['unittest', 'assert', 'test cases', 'TestSuite'], R`
import unittest, io

def is_palindrome(text):
    cleaned = [c.lower() for c in text if c.isalnum()]
    return cleaned == cleaned[::-1]

assert is_palindrome("Racecar")
assert not is_palindrome("hello")

class PalindromeTests(unittest.TestCase):
    def test_sentence(self):
        self.assertTrue(is_palindrome("A man, a plan, a canal: Panama"))
    def test_empty(self):
        self.assertTrue(is_palindrome(""))
    def test_wrong_on_purpose(self):
        self.assertFalse(is_palindrome("noon"))

suite = unittest.TestLoader().loadTestsFromTestCase(PalindromeTests)
stream = io.StringIO()
result = unittest.TextTestRunner(stream=stream, verbosity=0).run(suite)
print("ran:", result.testsRun, "failures:", len(result.failures))
for case, _ in result.failures:
    print("failed:", case.id().split(".")[-1])`),
]
