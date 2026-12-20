import { E, type Example } from './exampleTypes'
const R = String.raw
/* Python Foundation (CDM-PYF-110) and language-level examples. All run in the browser with the PyLens tracer. */
export const CORE: Example[] = [
E('py-hello', 'Hello, Python', 'Your first program: run lines top to bottom and print to the output.', 'beginner', 'python', ['print', 'strings', 'comments'], R`
# A program is a list of instructions. Python runs them top to bottom.
print("Hello, world!")
name = "PyLens"
print("Welcome to", name)`, { usecase: 'Checking that your tools work before a project starts.' }),
E('py-env', 'The Python environment', 'Ask the running interpreter about itself: version, platform and where imports come from. Virtual environments keep each project’s packages separate (a concept; this runtime is one fixed environment).', 'beginner', 'python', ['interpreter', 'sys', 'virtual environments'], R`
import sys
print("Python version:", sys.version_info.major, sys.version_info.minor)
print("Platform:", sys.platform)
print("Imports are searched in:", len(sys.path), "folders")
# In a normal project you would isolate packages with:  python -m venv .venv`),
E('py-vars', 'Variables and data types', 'A variable is a name for a value. Every value has a type.', 'beginner', 'python', ['variables', 'int', 'float', 'str', 'bool', 'None'], R`
age = 18
price = 9.99
name = "Asha"
is_student = True
nothing = None
print(type(age), type(price), type(name), type(is_student), type(nothing))
age = age + 1
print(name, "is now", age)`, { usecase: 'Storing a customer’s details while a program runs.' }),
E('py-convert', 'Operators and type conversion', 'Arithmetic, comparison and converting between types.', 'beginner', 'python', ['operators', 'int()', 'float()', 'str()', 'floor division'], R`
a = 7
b = 2
print(a + b, a - b, a * b, a / b, a // b, a % b, a ** b)
text = "42"
number = int(text) + 1
print(number, float("3.5"), str(number) + " items")
print(a > b, a == b, a > 3 and b > 3)`),
E('py-strings', 'Strings', 'Indexing, slicing, methods and f-strings.', 'beginner', 'python', ['strings', 'slicing', 'methods', 'f-strings'], R`
word = "  Data Science  "
clean = word.strip()
print(clean.upper(), clean.lower(), len(clean))
print(clean[0], clean[-1], clean[0:4])
print(clean.replace("Science", "Analytics"))
parts = clean.split(" ")
print(parts, f"{parts[0]} has {len(parts[0])} letters")`),
E('py-input', 'User input', 'input() pauses the program and waits for the user. Its answer is always text.', 'beginner', 'python', ['input()', 'type conversion', 'f-strings'], R`
name = input("What is your name? ")
age = int(input("How old are you? "))
print("Hello,", name)
print("Next year you will be", age + 1)`, { inputs: ['Asha', '17'] }),
E('py-if', 'If / else decisions', 'A condition picks which block runs.', 'beginner', 'python', ['if', 'elif', 'else', 'comparison'], R`
age = 18

if age >= 18:
    print("Adult")
else:
    print("Minor")

print("Finished")`),
E('py-nested', 'Nested conditions and boolean logic', 'Combine conditions with and / or / not, and nest decisions.', 'beginner', 'python', ['and', 'or', 'not', 'nested if'], R`
score = 72
attendance = 90
if score >= 40:
    if score >= 70 and attendance >= 85:
        grade = "Distinction"
    elif score >= 55:
        grade = "Merit"
    else:
        grade = "Pass"
else:
    grade = "Retake"
print("Grade:", grade)`),
E('py-for', 'For loops', 'Repeat a block for every item; accumulate a total.', 'beginner', 'python', ['for', 'range', 'accumulator'], R`
total = 0
for i in range(1, 5):
    total += i
    print("i =", i, "total =", total)
print("Sum:", total)`),
E('py-while', 'While loops', 'Repeat while a condition is true; break and continue change the flow.', 'beginner', 'python', ['while', 'break', 'continue'], R`
n = 5
while n > 0:
    n -= 1
    if n == 3:
        continue
    if n == 1:
        break
    print("n is", n)
print("Done with n =", n)`),
E('py-nested-loops', 'Nested loops', 'A loop inside a loop: the inner one finishes for every round of the outer one.', 'intermediate', 'python', ['nested loops', 'range'], R`
for row in range(1, 4):
    line = ""
    for col in range(1, 4):
        line += str(row * col) + " "
    print(line)`),
E('py-debug', 'Basic debugging', 'Find a bug by tracing values: the average ignores the last score.', 'beginner', 'python', ['debugging', 'print debugging', 'off-by-one'], R`
scores = [70, 80, 90]
total = 0
for i in range(len(scores) - 1):   # BUG: stops one item early
    total += scores[i]
average = total / len(scores)
print("Average:", average)         # expected 80.0
print("Total so far:", total)`, { note: 'Step through and watch total: it never includes 90.' }),
E('py-lists', 'Lists', 'Ordered, changeable collections.', 'beginner', 'python', ['list', 'indexing', 'slicing', 'append', 'sort'], R`
nums = [5, 2, 9]
nums.append(1)
nums.sort()
print(nums, nums[0], nums[-1], nums[1:3], len(nums))
nums.remove(9)
print(nums, 2 in nums)`),
E('py-tuple-set', 'Tuples and sets', 'A tuple cannot change; a set keeps only unique items.', 'beginner', 'python', ['tuple', 'set', 'immutability', 'uniqueness'], R`
point = (3, 4)
x, y = point
print(x, y)
visitors = ["a", "b", "a", "c", "b"]
unique = set(visitors)
print(unique, len(unique))
print(unique & {"a", "z"})`),
E('py-dict', 'Dictionaries', 'Key → value lookups; counting words.', 'beginner', 'python', ['dict', 'keys', 'get', 'counting'], R`
words = ["red", "blue", "red", "green", "red"]
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)
print(counts["red"], list(counts.keys()))`),
E('py-comp', 'Comprehensions', 'Build a list or dict from a loop in one line.', 'intermediate', 'python', ['list comprehension', 'dict comprehension', 'filtering'], R`
squares = [n * n for n in range(6)]
evens = [n for n in range(10) if n % 2 == 0]
lengths = {w: len(w) for w in ["pi", "python", "py"]}
print(squares, evens, lengths)`),
E('py-func', 'Functions, parameters and return values', 'Reusable code with inputs and an output; defaults and keywords.', 'beginner', 'python', ['def', 'parameters', 'return', 'default arguments'], R`
def area(width, height=1):
    return width * height

def describe(name, score):
    return name + " scored " + str(score)

print(area(3, 4))
print(area(5))
msg = describe("Asha", area(2, 3))
print(msg)`),
E('py-scope', 'Scope', 'Variables inside a function are local; the global one is untouched.', 'intermediate', 'python', ['scope', 'local', 'global'], R`
x = "global"

def show():
    x = "local"
    print("inside:", x)

show()
print("outside:", x)

def counter():
    total = 0
    def add(n):
        nonlocal total
        total += n
        return total
    return add

add = counter()
print(add(2), add(3))`),
E('py-edge', 'Reusable functions and edge cases', 'A function that survives empty input and bad values.', 'intermediate', 'python', ['edge cases', 'guards', 'return None'], R`
def average(values):
    if not values:
        return None
    return sum(values) / len(values)

print(average([2, 4, 6]))
print(average([]))
print(average([7]))`),
E('py-recursion', 'Recursion: factorial', 'A function that calls itself; watch the call stack grow and shrink.', 'intermediate', 'python', ['recursion', 'base case', 'call stack'], R`
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

print(fact(4))`),
E('py-fib', 'Recursion: Fibonacci', 'Two recursive calls per step: the call tree branches.', 'intermediate', 'python', ['recursion', 'call tree'], R`
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(4))`),
E('py-alias', 'Aliasing and mutation', 'Two names, one list: changing it through one name changes it for both.', 'intermediate', 'python', ['aliasing', 'mutability', 'references'], R`
def modify(numbers):
    numbers.append(4)
    return numbers

a = [1, 2, 3]
b = a

print("Before:", a)

modify(b)

print("After:", a)
print("Same object:", a is b)`),
E('py-mutable', 'Mutable vs immutable', 'Integers, tuples and lists react differently to "+=".', 'intermediate', 'python', ['mutability', 'immutability', 'copy'], R`
x = 5
y = x
y += 1
s = (1, 2)
t = s
t += (3,)
l1 = [1]
l2 = l1
l2 += [2]
print(x, y, s, t, l1, l2)`),
E('py-class', 'Classes and objects', 'A class is a blueprint; each object has its own data.', 'intermediate', 'python', ['class', '__init__', 'methods', 'inheritance'], R`
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return self.name + " makes a sound"

class Dog(Animal):
    def speak(self):
        return self.name + " barks"

pets = [Animal("Generic"), Dog("Rex")]
for p in pets:
    print(p.speak())`),
E('py-exceptions', 'Exception handling', 'try / except / finally: handle an error instead of crashing.', 'intermediate', 'python', ['try', 'except', 'finally', 'ZeroDivisionError'], R`
def div(a, b):
    return a / b

try:
    print(div(10, 2))
    print(div(1, 0))
except ZeroDivisionError:
    print("Cannot divide by zero")
finally:
    print("Always runs")
print("Program continues")`),
E('py-mistake', 'A common beginner mistake', 'Joining text and a number with +. Run it to see the Error Inspector explain and fix it.', 'beginner', 'python', ['TypeError', 'str()', 'f-strings'], R`
items = 3
price = 9.5
print("Items: " + items)
print("Total: " + str(items * price))`, { expectError: 'TypeError' }),
E('py-files', 'File handling', 'Write a file, read it back, append a line. (Files live in the browser’s virtual file system.)', 'intermediate', 'python', ['open', 'with', 'read', 'write'], R`
with open("notes.txt", "w") as f:
    f.write("first line\n")
    f.write("second line\n")
with open("notes.txt", "a") as f:
    f.write("third line\n")
with open("notes.txt") as f:
    lines = f.read().splitlines()
print(len(lines), lines)`),
E('py-csv', 'Reading CSV with the csv module', 'Read a table row by row and total a column. Uses the sample orders.csv.', 'intermediate', 'python', ['csv', 'DictReader', 'files'], R`
import csv
total = 0
with open("orders.csv") as f:
    for row in csv.DictReader(f):
        if row["units"]:
            total += int(row["units"]) * float(row["unit_price"])
print("Revenue:", round(total, 2))`, { datasets: ['orders.csv'] }),
E('py-json', 'JSON', 'Convert between Python dicts and JSON text.', 'intermediate', 'python', ['json', 'dumps', 'loads', 'nested data'], R`
import json
person = {"name": "Asha", "skills": ["python", "sql"], "active": True}
text = json.dumps(person)
print(text)
back = json.loads(text)
print(back["skills"][0], type(back))`),
E('py-modules', 'Modules and packages', 'import brings code from other files; the standard library has many modules.', 'beginner', 'python', ['import', 'math', 'statistics', 'collections'], R`
import math
import statistics
from collections import Counter

print(math.sqrt(16), math.pi)
print(statistics.mean([2, 4, 6]))
print(Counter("banana").most_common(1))
# Dependencies of a real project are listed in requirements.txt and installed with pip.`),
E('py-typehints', 'Type hints and assertions', 'Hints document intent; assert checks that something you rely on is true.', 'intermediate', 'python', ['type hints', 'assert'], R`
def discount(price: float, percent: float) -> float:
    assert 0 <= percent <= 100, "percent must be between 0 and 100"
    return price * (1 - percent / 100)

print(discount(200.0, 25))
print(discount(80.0, 10))`),
E('py-tests-logging', 'Basic tests and logging', 'Check behaviour with simple test functions and record what happens with logging.', 'intermediate', 'python', ['tests', 'assert', 'logging'], R`
import logging, sys
logging.basicConfig(stream=sys.stdout, level=logging.INFO, format="%(levelname)s: %(message)s")

def is_even(n):
    return n % 2 == 0

def test_is_even():
    assert is_even(4)
    assert not is_even(7)

test_is_even()
logging.info("is_even tests passed")
logging.warning("this is only a demo")`),
E('py-http', 'REST API responses (prepared data)', 'Parse an API response and handle error codes. A real network call is not possible from this runtime, so a prepared response stands in.', 'intermediate', 'python', ['REST', 'JSON parsing', 'status codes', 'error responses'], R`
import json
def fake_get(url):
    if "missing" in url:
        return 404, '{"error": "not found"}'
    return 200, '{"city": "Pune", "temp_c": 31.5, "tags": ["sunny", "dry"]}'

for url in ["https://api.example.com/weather", "https://api.example.com/missing"]:
    status, body = fake_get(url)
    data = json.loads(body)
    if status == 200:
        print(data["city"], data["temp_c"], data["tags"][0])
    else:
        print("Request failed:", status, data["error"])`, { note: 'Prepared response: no network request is made.' }),
E('py-env-secrets', 'Environment variables and safe credentials', 'Read secrets from the environment, never from the source code, and never print them.', 'intermediate', 'python', ['os.environ', 'secrets', 'defaults'], R`
import os
api_key = os.environ.get("MY_API_KEY")        # set outside the program
if api_key is None:
    print("No API key configured: skipping the call")
else:
    print("Key found, last 4 characters:", api_key[-4:])
# BAD:  api_key = "sk-123..."   (secrets in source code end up in Git)`),
E('py-ai-review', 'Reviewing AI-generated code', 'A generated function looks fine but fails its tests. Writing tests first catches it.', 'intermediate', 'python', ['code review', 'tests', 'debugging'], R`
def median(values):            # imagine an assistant wrote this
    values = sorted(values)
    return values[len(values) // 2]

def median_fixed(values):
    v = sorted(values)
    mid = len(v) // 2
    return v[mid] if len(v) % 2 else (v[mid - 1] + v[mid]) / 2

for func in (median, median_fixed):
    ok = func([1, 2, 3]) == 2 and func([1, 2, 3, 4]) == 2.5
    print(func.__name__, "passes" if ok else "FAILS")`),
]
import { DATA } from './examplesData'
import { ML } from './examplesMl'
import { LANG } from './examplesLang'
export const EXAMPLES: Example[] = [...CORE, ...LANG, ...DATA, ...ML]
export const BY_ID = new Map(EXAMPLES.map(e => [e.id, e]))
export type { Example }
