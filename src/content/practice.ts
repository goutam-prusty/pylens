/** Practice: exercises (small tasks, challenges, debugging and code-review tasks) and guided multi-file projects.
 *  Every item is verified in the real runtime by tests/run_practice.mjs: solution + check passes, starter + check fails.
 *  Python sources use String.raw so backslashes reach Python untouched. */
import type { Exercise, Project } from './types'

const r = String.raw

export const EXERCISES: Exercise[] = [
  // ───────────────────────── fundamentals ─────────────────────────
  {
    id: 'ex-greet', title: 'Greet someone politely', kind: 'exercise', level: 'beginner', topic: 'fundamentals',
    prompt: "Write a function `greet(name)` that returns (not prints) the text `Hello, NAME!`. Spaces around the name are ignored. If the name is empty or only spaces, greet the word `stranger` instead.",
    starter: r`def greet(name):
    # return a greeting such as "Hello, Asha!"
    pass
`,
    check: r`assert isinstance(greet("Asha"), str), "greet should return a string, not print it"
assert greet("Asha") == "Hello, Asha!", 'greet("Asha") should be "Hello, Asha!"'
assert greet("  Li  ") == "Hello, Li!", "surrounding spaces should be removed"
assert greet("") == "Hello, stranger!", "an empty name should become 'stranger'"
assert greet("   ") == "Hello, stranger!", "a name of only spaces should become 'stranger'"
`,
    solution: r`def greet(name):
    name = name.strip()
    if not name:
        name = "stranger"
    return "Hello, " + name + "!"
`,
    hints: ["Strings have a method that removes surrounding whitespace: `strip()`.", "An empty string is falsy, so `if not name:` detects it.", "Build the result with `\"Hello, \" + name + \"!\"` and `return` it."],
    explanation: "`strip()` removes the spaces, `if not name` handles the empty case, and `return` hands the text back so the caller decides what to do with it (print it, store it, test it).",
  },
  {
    id: 'ex-count-evens', title: 'Count the even numbers', kind: 'debug', level: 'beginner', topic: 'fundamentals',
    prompt: "`count_evens(nums)` should return how many numbers in the list are even. It gives wrong answers. Find the bug and fix it.",
    starter: r`def count_evens(nums):
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
        return count
`,
    check: r`assert count_evens([]) == 0, "an empty list has 0 even numbers"
assert count_evens([2, 4, 6]) == 3, "count_evens([2, 4, 6]) should be 3"
assert count_evens([1, 3, 5]) == 0, "count_evens([1, 3, 5]) should be 0"
assert count_evens([1, 2, 4]) == 2, "count_evens([1, 2, 4]) should be 2"
assert count_evens([-2, -1, 0, 7, 10]) == 3, "negative numbers and zero count too"
`,
    solution: r`def count_evens(nums):
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
    return count
`,
    hints: ["Run it on [1, 2, 4] and step through: how many times does the loop body run?", "Look at the indentation of `return count`.", "`return` ends the function immediately. Move it out of the loop (one level left)."],
    explanation: "`return count` was indented inside the `for` loop, so the function returned after the first number. Indentation decides which block a line belongs to: the return must run once, after the loop.",
  },
  // ───────────────────────── types & operators ─────────────────────────
  {
    id: 'ex-input-average', title: 'Average of two typed numbers', kind: 'debug', level: 'beginner', topic: 'types-operators',
    prompt: "The program reads two numbers with `input()` and should store their average in the variable `average`. It crashes. Fix it so that typing 5 and 10 gives `average == 7.5`.",
    starter: r`a = input("First number: ")
b = input("Second number: ")
average = (a + b) / 2
`,
    inputs: ['5', '10'],
    check: r`assert average == 7.5, "with inputs 5 and 10 the average should be 7.5, got %r" % (average,)
`,
    solution: r`a = float(input("First number: "))
b = float(input("Second number: "))
average = (a + b) / 2
`,
    hints: ["What type does input() return? Print `type(a)`.", "'5' + '10' joins text. You need numbers before adding.", "Wrap each input in `float(...)` (or `int(...)`)."],
    explanation: "`input()` always returns a string, so `+` glued the two texts together ('510') and `/` then failed. Convert with `float()` first; then `+` adds numbers.",
  },
  {
    id: 'ex-to-hms', title: 'Seconds to hours, minutes, seconds', kind: 'exercise', level: 'beginner', topic: 'types-operators',
    prompt: "Write `to_hms(total_seconds)` returning a tuple `(hours, minutes, seconds)`. For example `to_hms(3661)` is `(1, 1, 1)`. Hours may exceed 23. Negative input should raise `ValueError`.",
    starter: r`def to_hms(total_seconds):
    pass
`,
    check: r`assert to_hms(0) == (0, 0, 0), "to_hms(0) should be (0, 0, 0)"
assert to_hms(59) == (0, 0, 59), "to_hms(59) should be (0, 0, 59)"
assert to_hms(3600) == (1, 0, 0), "to_hms(3600) should be (1, 0, 0)"
assert to_hms(3661) == (1, 1, 1), "to_hms(3661) should be (1, 1, 1)"
assert to_hms(86399) == (23, 59, 59), "to_hms(86399) should be (23, 59, 59)"
assert to_hms(90000) == (25, 0, 0), "hours are not wrapped at 24"
try:
    to_hms(-1)
except ValueError:
    pass
else:
    raise AssertionError("to_hms(-1) should raise ValueError")
`,
    solution: r`def to_hms(total_seconds):
    if total_seconds < 0:
        raise ValueError("seconds cannot be negative")
    minutes, seconds = divmod(total_seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return (hours, minutes, seconds)
`,
    hints: ["`//` is whole-number division and `%` is the remainder.", "`divmod(a, b)` gives both at once: `divmod(3661, 60)` is `(61, 1)`.", "Split off seconds first, then split the minutes into hours and minutes."],
    explanation: "Repeated `divmod` peels units off from smallest to largest. Raising `ValueError` for impossible input is clearer than returning nonsense.",
  },
  // ───────────────────────── control flow ─────────────────────────
  {
    id: 'ex-fizzbuzz', title: 'FizzBuzz list', kind: 'exercise', level: 'beginner', topic: 'control-flow',
    prompt: "Write `fizzbuzz(n)` returning a list of strings for the numbers 1 to n: `'Fizz'` for multiples of 3, `'Buzz'` for multiples of 5, `'FizzBuzz'` for both, otherwise the number as text. `fizzbuzz(0)` is an empty list.",
    starter: r`def fizzbuzz(n):
    pass
`,
    check: r`assert fizzbuzz(5) == ["1", "2", "Fizz", "4", "Buzz"], "fizzbuzz(5) is wrong"
assert fizzbuzz(0) == [], "fizzbuzz(0) should be []"
_r = fizzbuzz(30)
assert len(_r) == 30, "fizzbuzz(30) should have 30 items"
assert _r[14] == "FizzBuzz", "15 is a multiple of both 3 and 5"
assert _r[29] == "FizzBuzz", "30 is a multiple of both 3 and 5"
assert _r[19] == "Buzz" and _r[20] == "Fizz" and _r[21] == "22", "check 20, 21 and 22"
`,
    solution: r`def fizzbuzz(n):
    out = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            out.append("FizzBuzz")
        elif i % 3 == 0:
            out.append("Fizz")
        elif i % 5 == 0:
            out.append("Buzz")
        else:
            out.append(str(i))
    return out
`,
    hints: ["Loop with `range(1, n + 1)`: the end is exclusive.", "Test the 'both' case first, otherwise 15 is caught by the 3 rule.", "`i % 15 == 0` means both; the else branch uses `str(i)`."],
    explanation: "Order matters in an if/elif chain: the most specific condition (both) must come first because only the first true branch runs.",
  },
  {
    id: 'ex-sum-to', title: 'Sum from 1 to n', kind: 'debug', level: 'beginner', topic: 'control-flow',
    prompt: "`sum_to(n)` should return 1 + 2 + ... + n (and 0 when n is 0). It is always too small. Fix it.",
    starter: r`def sum_to(n):
    total = 0
    for i in range(1, n):
        total += i
    return total
`,
    check: r`assert sum_to(0) == 0, "sum_to(0) should be 0"
assert sum_to(1) == 1, "sum_to(1) should be 1"
assert sum_to(4) == 10, "sum_to(4) should be 10"
assert sum_to(10) == 55, "sum_to(10) should be 55"
assert sum_to(100) == 5050, "sum_to(100) should be 5050"
`,
    solution: r`def sum_to(n):
    total = 0
    for i in range(1, n + 1):
        total += i
    return total
`,
    hints: ["Try `sum_to(1)`. Which numbers does the loop visit?", "`range(1, n)` stops before n.", "Use `range(1, n + 1)`."],
    explanation: "An off-by-one error: `range(a, b)` includes a but excludes b, so to include n the stop value must be n + 1.",
  },
  {
    id: 'ex-leap-year', title: 'Leap years', kind: 'debug', level: 'beginner', topic: 'control-flow',
    prompt: "`is_leap_year(year)` follows the Gregorian rule: divisible by 4, except centuries, except centuries divisible by 400. It is wrong for some years. Fix it.",
    starter: r`def is_leap_year(year):
    return year % 4 == 0 and year % 100 != 0
`,
    check: r`for _y in (2024, 2020, 1996, 2000, 1600):
    assert is_leap_year(_y) is True, "%d is a leap year" % _y
for _y in (2023, 2100, 1900, 1800, 2019):
    assert is_leap_year(_y) is False, "%d is not a leap year" % _y
`,
    solution: r`def is_leap_year(year):
    return (year % 4 == 0 and year % 100 != 0) or year % 400 == 0
`,
    hints: ["Test 2000 by hand: is it a leap year? What does the function say?", "The rule has a third part that the code never mentions.", "Add `or year % 400 == 0` around the existing condition."],
    explanation: "The condition handled 'divisible by 4, but not by 100' and forgot 'unless divisible by 400'. Boolean logic bugs hide in the exceptions to exceptions, so test the boundary years (1900, 2000).",
  },
  {
    id: 'ex-collatz', title: 'Collatz: steps and longest chain', kind: 'challenge', level: 'intermediate', topic: 'control-flow',
    prompt: "Write `collatz_steps(n)`: repeat 'if n is even halve it, otherwise triple it and add 1' until n is 1, and return how many steps that took (`collatz_steps(1)` is 0, `collatz_steps(6)` is 8). Raise `ValueError` for n < 1. Then write `longest_collatz(limit)` returning the starting number below `limit` with the most steps (the smallest one if several tie).",
    starter: r`def collatz_steps(n):
    pass

def longest_collatz(limit):
    pass
`,
    check: r`assert collatz_steps(1) == 0, "collatz_steps(1) should be 0"
assert collatz_steps(6) == 8, "collatz_steps(6) should be 8"
assert collatz_steps(7) == 16, "collatz_steps(7) should be 16"
assert collatz_steps(27) == 111, "collatz_steps(27) should be 111"
try:
    collatz_steps(0)
except ValueError:
    pass
else:
    raise AssertionError("collatz_steps(0) should raise ValueError")
assert longest_collatz(2) == 1, "longest_collatz(2) should be 1"
assert longest_collatz(10) == 9, "longest_collatz(10) should be 9"
assert longest_collatz(30) == 27, "longest_collatz(30) should be 27"
assert longest_collatz(1000) == 871, "longest_collatz(1000) should be 871"
`,
    solution: r`def collatz_steps(n):
    if n < 1:
        raise ValueError("n must be at least 1")
    steps = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
    return steps

def longest_collatz(limit):
    best, best_steps = 1, 0
    for start in range(1, limit):
        s = collatz_steps(start)
        if s > best_steps:
            best, best_steps = start, s
    return best
`,
    hints: ["Use a `while n != 1:` loop and a counter.", "`n // 2` keeps n an integer; do not use `/`.", "For the longest chain keep the best start and best step count so far, and only replace on a strictly larger count (that keeps the smallest on ties)."],
    explanation: "A while loop fits because you do not know the number of steps in advance. Updating the best only on a strictly greater value gives the smallest start on ties.",
  },
  // ───────────────────────── functions ─────────────────────────
  {
    id: 'ex-add-item', title: 'The list that remembers', kind: 'debug', level: 'intermediate', topic: 'functions',
    prompt: "`add_item(item, bucket=None-ish)` should append `item` to `bucket` and return it. When no bucket is given it must start with a fresh empty list every call. Right now the second call remembers the first. Fix it.",
    starter: r`def add_item(item, bucket=[]):
    bucket.append(item)
    return bucket
`,
    check: r`_a = add_item(1)
_b = add_item(2)
assert _a == [1], "first call without a bucket should return [1], got %r" % (_a,)
assert _b == [2], "second call without a bucket should return [2], got %r (a shared default list?)" % (_b,)
_mine = [9]
_out = add_item(1, _mine)
assert _out is _mine and _mine == [9, 1], "when a bucket is given, append to that very list"
assert add_item(5) == [5], "the default must be a new list each time"
`,
    solution: r`def add_item(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket
`,
    hints: ["Call `add_item(1)` then `add_item(2)` and print both results.", "Default values are created once, when `def` runs, not on each call.", "Use `bucket=None` and create the list inside the function when it is None."],
    explanation: "A default value like `[]` is evaluated once and shared by every call. Mutating it leaks state between calls. Use `None` as the marker and build a new list inside.",
  },
  {
    id: 'ex-clamp', title: 'Clamp a value', kind: 'debug', level: 'beginner', topic: 'functions',
    prompt: "`clamp(value, low, high)` should return `low` if value is below it, `high` if above, otherwise the value. If `low > high` it raises `ValueError`. The function computes something but the caller always gets `None`. Fix it.",
    starter: r`def clamp(value, low, high):
    if low > high:
        raise ValueError("low must not exceed high")
    result = value
    if value < low:
        result = low
    elif value > high:
        result = high
`,
    check: r`assert clamp(5, 0, 10) == 5, "clamp(5, 0, 10) should be 5"
assert clamp(-3, 0, 10) == 0, "clamp(-3, 0, 10) should be 0"
assert clamp(42, 0, 10) == 10, "clamp(42, 0, 10) should be 10"
assert clamp(0, 0, 10) == 0 and clamp(10, 0, 10) == 10, "the limits themselves are allowed"
assert clamp(2.5, 1, 2) == 2, "works with floats"
try:
    clamp(1, 5, 2)
except ValueError:
    pass
else:
    raise AssertionError("low > high should raise ValueError")
`,
    solution: r`def clamp(value, low, high):
    if low > high:
        raise ValueError("low must not exceed high")
    result = value
    if value < low:
        result = low
    elif value > high:
        result = high
    return result
`,
    hints: ["Print `clamp(5, 0, 10)`. What do you see?", "A function without a `return` gives back `None`.", "Add `return result` at the end."],
    explanation: "Computing a value is not the same as returning it. Without `return`, Python quietly returns `None`, which later shows up as confusing errors.",
  },
  {
    id: 'ex-make-tag', title: 'HTML tag builder', kind: 'exercise', level: 'intermediate', topic: 'functions',
    prompt: "Write `make_tag(name, *children, **attrs)` returning an HTML string: the attributes sorted by name as `key=\"value\"`, and all children joined as text. `make_tag('a', 'hi', href='x')` is `<a href=\"x\">hi</a>`. With no children the tag is still opened and closed: `<br></br>`.",
    starter: r`def make_tag(name, *children, **attrs):
    pass
`,
    check: r`assert make_tag("p", "Hi") == "<p>Hi</p>", "make_tag('p', 'Hi') should be <p>Hi</p>"
assert make_tag("br") == "<br></br>", "no children: <br></br>"
assert make_tag("a", "hi", "!", href="x", title="t") == '<a href="x" title="t">hi!</a>', "several children and attributes"
assert make_tag("a", z="1", b="2") == '<a b="2" z="1"></a>', "attributes must be sorted by name"
assert make_tag("li", 3) == "<li>3</li>", "children that are not strings are converted"
`,
    solution: r`def make_tag(name, *children, **attrs):
    attr_text = "".join(' %s="%s"' % (k, attrs[k]) for k in sorted(attrs))
    inner = "".join(str(c) for c in children)
    return "<%s%s>%s</%s>" % (name, attr_text, inner, name)
`,
    hints: ["`*children` collects extra positional arguments into a tuple, `**attrs` collects keyword arguments into a dict.", "`sorted(attrs)` gives the keys in order.", "Join with `''.join(...)` and convert children with `str(...)`."],
    explanation: "`*args` and `**kwargs` let a function accept any number of positional or keyword arguments, which is how many real APIs (print, dict, HTML builders) are designed.",
  },
  // ───────────────────────── data structures ─────────────────────────
  {
    id: 'ex-word-counts', title: 'Count words', kind: 'exercise', level: 'beginner', topic: 'data-structures',
    prompt: "Write `word_counts(text)` returning a dictionary of how often each word appears. Ignore case, and strip the punctuation `. , ! ? ; : \" ' ( )` from the start and end of each word (but not the middle, so `it's` stays). Items that become empty are skipped.",
    starter: r`def word_counts(text):
    pass
`,
    check: r`assert word_counts("The cat and the hat.") == {"the": 2, "cat": 1, "and": 1, "hat": 1}, "basic counting is wrong"
assert word_counts("Hello, hello!!") == {"hello": 2}, "case and punctuation should be ignored"
assert word_counts("") == {}, "empty text gives an empty dict"
assert word_counts("it's fine, really") == {"it's": 1, "fine": 1, "really": 1}, "apostrophes inside a word stay"
assert word_counts("(Yes) 'no' yes?") == {"yes": 2, "no": 1}, "brackets and quotes are stripped"
`,
    solution: r`def word_counts(text):
    counts = {}
    for raw in text.lower().split():
        word = raw.strip('.,!?;:"\'()')
        if word:
            counts[word] = counts.get(word, 0) + 1
    return counts
`,
    hints: ["`text.lower().split()` gives a list of lowercase words.", "`word.strip(chars)` removes any of those characters from both ends.", "`counts[word] = counts.get(word, 0) + 1` is the classic counting idiom."],
    explanation: "A dictionary maps each word to a count. `dict.get(key, 0)` avoids a KeyError the first time a word is seen. (`collections.Counter` does the same job.)",
  },
  {
    id: 'ex-remove-negatives', title: 'Remove the negatives', kind: 'debug', level: 'intermediate', topic: 'data-structures',
    prompt: "`remove_negatives(nums)` should return the list without any negative numbers. Sometimes negatives survive. Find out when, and fix it.",
    starter: r`def remove_negatives(nums):
    for n in nums:
        if n < 0:
            nums.remove(n)
    return nums
`,
    check: r`assert remove_negatives([1, -2, 3]) == [1, 3], "remove_negatives([1, -2, 3]) should be [1, 3]"
assert remove_negatives([-1, -2, 3]) == [3], "two negatives in a row: expected [3]"
assert remove_negatives([1, -1, -2, -3, 4]) == [1, 4], "expected [1, 4]"
assert remove_negatives([]) == [], "empty list stays empty"
assert remove_negatives([0, 5]) == [0, 5], "zero is not negative"
assert remove_negatives([-5, -5, -5]) == [], "all negative gives []"
`,
    solution: r`def remove_negatives(nums):
    return [n for n in nums if n >= 0]
`,
    hints: ["Try `[-1, -2, 3]`. Which items does the loop actually see?", "Removing from a list while looping over it shifts the remaining items under the loop.", "Build a new list instead, e.g. with a comprehension."],
    explanation: "Deleting items from the list being iterated makes the iterator skip the element that moved into the freed slot. Build a new list (a comprehension) rather than mutating during iteration.",
  },
  {
    id: 'ex-group-anagrams', title: 'Group the anagrams', kind: 'challenge', level: 'intermediate', topic: 'data-structures',
    prompt: "Write `group_anagrams(words)` returning a list of groups; words that use exactly the same letters share a group. Sort the words inside each group, and sort the groups by their first word. Matching is case-sensitive. `['eat','tea','tan','ate','nat','bat']` gives `[['ate','eat','tea'], ['bat'], ['nat','tan']]`.",
    starter: r`def group_anagrams(words):
    pass
`,
    check: r`assert group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"]) == [["ate", "eat", "tea"], ["bat"], ["nat", "tan"]], "the example from the prompt is wrong"
assert group_anagrams([]) == [], "no words, no groups"
assert group_anagrams(["a", "a"]) == [["a", "a"]], "duplicates are kept"
assert group_anagrams(["listen", "silent", "enlist", "google", "gogole", "cat"]) == [["cat"], ["enlist", "listen", "silent"], ["gogole", "google"]], "listen/silent/enlist"
assert group_anagrams(["Ab", "bA", "ab"]) == [["Ab", "bA"], ["ab"]], "case-sensitive: 'Ab' and 'ab' differ"
`,
    solution: r`def group_anagrams(words):
    groups = {}
    for w in words:
        key = "".join(sorted(w))
        groups.setdefault(key, []).append(w)
    return sorted(sorted(g) for g in groups.values())
`,
    hints: ["Two words are anagrams when their sorted letters are equal.", "Use the sorted letters as a dictionary key whose value is a list of words.", "`sorted(sorted(g) for g in groups.values())` orders words inside groups and then the groups themselves."],
    explanation: "Choosing a canonical key (the sorted letters) turns 'are these the same up to order?' into a dictionary lookup, which is both simpler and faster than comparing every pair.",
  },
  // ───────────────────────── modules & imports ─────────────────────────
  {
    id: 'ex-split-filename', title: 'Split a file name with pathlib', kind: 'exercise', level: 'beginner', topic: 'modules-imports',
    prompt: "Import `PurePosixPath` from the `pathlib` module and write `split_filename(path)` returning `(stem, suffix)` of the last part of a path: `'/a/b/report.pdf'` gives `('report', '.pdf')`. Only the last extension counts (`archive.tar.gz` gives `('archive.tar', '.gz')`), and a name without extension has an empty suffix.",
    starter: r`# import what you need here

def split_filename(path):
    pass
`,
    check: r`assert split_filename("/a/b/report.pdf") == ("report", ".pdf"), "'/a/b/report.pdf' should be ('report', '.pdf')"
assert split_filename("archive.tar.gz") == ("archive.tar", ".gz"), "only the last extension is the suffix"
assert split_filename("README") == ("README", ""), "no extension gives an empty suffix"
assert split_filename("data/2025/") == ("2025", ""), "a trailing slash is ignored"
assert split_filename(".bashrc") == (".bashrc", ""), "a leading dot is part of the name, not an extension"
`,
    solution: r`from pathlib import PurePosixPath

def split_filename(path):
    p = PurePosixPath(path)
    return (p.stem, p.suffix)
`,
    hints: ["`from pathlib import PurePosixPath` brings the class into your namespace.", "A path object has attributes `.stem` and `.suffix`.", "`return (PurePosixPath(path).stem, PurePosixPath(path).suffix)`"],
    explanation: "The standard library already solves path parsing correctly, including the edge cases (dotfiles, trailing slashes) that hand-written `split('.')` code gets wrong. Knowing what to import is a core Python skill.",
  },
  // ───────────────────────── exceptions & debugging ─────────────────────────
  {
    id: 'ex-shadowed-max', title: 'A name that hides a built-in', kind: 'debug', level: 'intermediate', topic: 'exceptions-debugging',
    prompt: "`best_score(scores)` should return the highest score, or 0 for an empty list. It crashes with `TypeError: 'int' object is not callable`. Find the cause (it is not inside the function) and fix it without changing what `best_score` returns.",
    starter: r`max = 0   # highest score seen so far

def best_score(scores):
    if not scores:
        return 0
    return max(scores)
`,
    check: r`import builtins
assert max is builtins.max, "the name 'max' still hides the built-in max()"
assert best_score([3, 9, 2]) == 9, "best_score([3, 9, 2]) should be 9"
assert best_score([]) == 0, "best_score([]) should be 0"
assert best_score([-4, -8]) == -4, "negative scores too"
`,
    solution: r`highest_seen = 0   # highest score seen so far

def best_score(scores):
    if not scores:
        return 0
    return max(scores)
`,
    hints: ["Read the traceback: which name is being called?", "Assigning `max = 0` replaced the built-in `max` in this module.", "Rename your variable so it does not reuse a built-in name."],
    explanation: "Assigning to a name at module level shadows the built-in with the same name. Calls to `max(...)` then hit the integer 0. Avoid naming variables `max`, `min`, `list`, `sum`, `str`, `id`, `type`.",
  },
  {
    id: 'ex-withdraw', title: 'Withdraw money safely', kind: 'exercise', level: 'intermediate', topic: 'exceptions-debugging',
    prompt: "Define your own exception `class InsufficientFunds(Exception)`. Write `withdraw(balance, amount)` that returns the new balance. A non-positive amount raises `ValueError`; an amount larger than the balance raises `InsufficientFunds`. Withdrawing exactly the balance is allowed.",
    starter: r`class InsufficientFunds(Exception):
    pass

def withdraw(balance, amount):
    pass
`,
    check: r`def _raises(exc, fn, *args):
    try:
        fn(*args)
    except exc:
        return True
    except Exception:
        return False
    return False

assert issubclass(InsufficientFunds, Exception), "InsufficientFunds must be an exception"
assert withdraw(100, 30) == 70, "withdraw(100, 30) should be 70"
assert withdraw(50, 50) == 0, "withdrawing the exact balance is allowed"
assert _raises(ValueError, withdraw, 100, 0), "amount 0 should raise ValueError"
assert _raises(ValueError, withdraw, 100, -5), "a negative amount should raise ValueError"
assert _raises(InsufficientFunds, withdraw, 10, 10.01), "more than the balance should raise InsufficientFunds"
assert not _raises(InsufficientFunds, withdraw, 10, -1), "a negative amount is a ValueError, not InsufficientFunds"
`,
    solution: r`class InsufficientFunds(Exception):
    pass

def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError("amount must be positive")
    if amount > balance:
        raise InsufficientFunds("balance %s is too low for %s" % (balance, amount))
    return balance - amount
`,
    hints: ["Check the invalid amount first, then the balance.", "`raise ValueError('message')` and `raise InsufficientFunds('message')`.", "Return `balance - amount` only when both checks pass."],
    explanation: "Different failures deserve different exception types so callers can handle them separately (`except InsufficientFunds:` can ask for a top-up, while a ValueError is a programming error).",
  },
  {
    id: 'ex-review-bare-except', title: 'Review: the bare except', kind: 'review', level: 'intermediate', topic: 'exceptions-debugging',
    prompt: "A teammate (or an AI assistant) wrote `read_number(text)`. It works for good input but hides problems. Review it: it should return 0 ONLY when the text is not a valid whole number. Any other error, such as passing `None`, must still surface as the normal exception.",
    starter: r`def read_number(text):
    try:
        return int(text)
    except:
        return 0
`,
    check: r`assert read_number("42") == 42, "read_number('42') should be 42"
assert read_number(" 7 ") == 7, "surrounding spaces are fine"
assert read_number("abc") == 0, "invalid text should give 0"
assert read_number("3.5") == 0, "a decimal is not a whole number: 0"
assert read_number("") == 0, "empty text gives 0"
try:
    read_number(None)
except TypeError:
    pass
else:
    raise AssertionError("read_number(None) should raise TypeError instead of silently returning 0")
`,
    solution: r`def read_number(text):
    try:
        return int(text)
    except ValueError:
        return 0
`,
    hints: ["Which exception does `int('abc')` raise? Which does `int(None)` raise?", "A bare `except:` catches everything, even `KeyboardInterrupt` and real bugs.", "Catch only `ValueError`."],
    explanation: "A bare `except:` turns every failure, including bugs and Ctrl+C, into a silent default. Catch the narrowest exception you expect, so unexpected problems stay visible.",
  },
  // ───────────────────────── advanced language ─────────────────────────
  {
    id: 'ex-chunked', title: 'Lazy chunks from any iterable', kind: 'exercise', level: 'intermediate', topic: 'advanced-language',
    prompt: "Write a generator function `chunked(iterable, size)` that yields lists of `size` items; the last list may be shorter. It must work lazily, even on an endless iterator such as `itertools.count()`. `size` below 1 raises `ValueError` as soon as iteration starts.",
    starter: r`def chunked(iterable, size):
    pass
`,
    check: r`import itertools
assert list(chunked([1, 2, 3, 4, 5], 2)) == [[1, 2], [3, 4], [5]], "chunked([1..5], 2) should be [[1, 2], [3, 4], [5]]"
assert list(chunked([], 3)) == [], "no items, no chunks"
assert list(chunked("abcd", 4)) == [["a", "b", "c", "d"]], "works on strings; one exact chunk"
assert list(chunked(range(3), 10)) == [[0, 1, 2]], "size larger than the data"
_g = chunked(itertools.count(), 3)
assert hasattr(_g, "__next__"), "chunked should return a generator/iterator"
assert next(_g) == [0, 1, 2] and next(_g) == [3, 4, 5], "must work lazily on an endless iterator"
try:
    list(chunked([1], 0))
except ValueError:
    pass
else:
    raise AssertionError("size 0 should raise ValueError")
`,
    solution: r`from itertools import islice

def chunked(iterable, size):
    if size < 1:
        raise ValueError("size must be at least 1")
    it = iter(iterable)
    while True:
        chunk = list(islice(it, size))
        if not chunk:
            return
        yield chunk
`,
    hints: ["Do not call `list(iterable)` first: that would never finish on an endless iterator.", "`iter(iterable)` gives an iterator that remembers its place; `itertools.islice(it, size)` takes the next `size` items.", "Loop forever, take a chunk, `return` when it is empty, otherwise `yield` it."],
    explanation: "A generator produces one chunk at a time and pauses between them, so memory stays small and infinite sources work. Reusing one shared iterator with `islice` is what makes each call continue where the last stopped.",
  },
  {
    id: 'ex-retry', title: 'A retry decorator', kind: 'challenge', level: 'advanced', topic: 'advanced-language',
    prompt: "Write a decorator factory `retry(times, exceptions=(Exception,))`. A function decorated with `@retry(3)` is called up to 3 times in total: if it raises one of `exceptions` it is tried again, and if the last attempt also fails, that exception is re-raised. Other exceptions are not retried. Arguments and return value pass through, and the wrapped function keeps its `__name__`. `times < 1` raises `ValueError`.",
    starter: r`def retry(times, exceptions=(Exception,)):
    pass
`,
    check: r`_calls = []

@retry(3)
def flaky():
    """Succeeds on the third try."""
    _calls.append(1)
    if len(_calls) < 3:
        raise ConnectionError("down")
    return "ok"

assert flaky() == "ok" and len(_calls) == 3, "flaky should succeed on attempt 3 (got %d attempts)" % len(_calls)
assert flaky.__name__ == "flaky", "the decorated function should keep its name (use functools.wraps)"
assert flaky.__doc__ == "Succeeds on the third try.", "the docstring should be kept too"

_seen = []

@retry(2)
def always_fails():
    _seen.append(1)
    raise ValueError("nope")

try:
    always_fails()
except ValueError:
    pass
else:
    raise AssertionError("the last failure should be re-raised")
assert len(_seen) == 2, "with times=2 the function should be called exactly 2 times, got %d" % len(_seen)

_k = []

@retry(3, exceptions=(KeyError,))
def wrong_kind():
    _k.append(1)
    raise ValueError("not retried")

try:
    wrong_kind()
except ValueError:
    pass
else:
    raise AssertionError("ValueError is not in exceptions, so it must propagate")
assert len(_k) == 1, "exceptions that are not listed must not be retried"

@retry(2)
def add(a, b=0):
    return a + b

assert add(1, b=2) == 3, "arguments must pass through"
try:
    retry(0)
except ValueError:
    pass
else:
    raise AssertionError("retry(0) should raise ValueError")
`,
    solution: r`import functools

def retry(times, exceptions=(Exception,)):
    if times < 1:
        raise ValueError("times must be at least 1")
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(times):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == times - 1:
                        raise
        return wrapper
    return decorator
`,
    hints: ["There are three layers: `retry(...)` returns a decorator, the decorator returns a wrapper.", "Inside the wrapper loop `for attempt in range(times)` and `return func(*args, **kwargs)` inside a try.", "In the `except`, re-raise with a bare `raise` on the last attempt; add `@functools.wraps(func)` to the wrapper."],
    explanation: "`@retry(3)` first calls `retry(3)`, then applies the returned decorator to the function. Closures let the wrapper remember `times` and `func`; `functools.wraps` copies the name and docstring so debugging tools still show the real function.",
  },
  {
    id: 'ex-temp-attr', title: 'A context manager that restores', kind: 'exercise', level: 'advanced', topic: 'advanced-language',
    prompt: "Write `temp_attr(obj, name, value)` usable as `with temp_attr(cfg, 'debug', True):`. Inside the block the attribute has the new value; afterwards it is restored to what it was, even if the block raised. If the attribute did not exist before, it is removed again afterwards.",
    starter: r`def temp_attr(obj, name, value):
    pass
`,
    check: r`class _Cfg:
    debug = False

_cfg = _Cfg()
with temp_attr(_cfg, "debug", True):
    assert _cfg.debug is True, "inside the block the new value should be visible"
assert _cfg.debug is False, "the old value should come back after the block"

try:
    with temp_attr(_cfg, "debug", 123):
        raise RuntimeError("boom")
except RuntimeError:
    pass
else:
    raise AssertionError("exceptions inside the block must not be swallowed")
assert _cfg.debug is False, "the value must be restored even when the block raises"

with temp_attr(_cfg, "extra", 1):
    assert _cfg.extra == 1, "a new attribute is visible inside"
assert not hasattr(_cfg, "extra"), "an attribute that did not exist must be removed afterwards"

_cfg.level = 3
with temp_attr(_cfg, "level", 9):
    pass
assert _cfg.level == 3, "instance attributes are restored too"
`,
    solution: r`from contextlib import contextmanager

_MISSING = object()

@contextmanager
def temp_attr(obj, name, value):
    old = getattr(obj, name, _MISSING)
    setattr(obj, name, value)
    try:
        yield obj
    finally:
        if old is _MISSING:
            delattr(obj, name)
        else:
            setattr(obj, name, old)
`,
    hints: ["`contextlib.contextmanager` turns a generator with one `yield` into a context manager.", "Code before `yield` is the setup, code after is the cleanup; wrap the yield in `try/finally`.", "Use a private sentinel (`object()`) as the default of `getattr` to tell 'missing' from `None`."],
    explanation: "`try/finally` around the `yield` guarantees the cleanup runs on success and on error. A sentinel object distinguishes 'attribute was missing' from 'attribute was None or False'.",
  },
  // ───────────────────────── files & serialization ─────────────────────────
  {
    id: 'ex-review-notes-file', title: 'Review: notes saved to a file', kind: 'review', level: 'beginner', topic: 'files-serialization',
    prompt: "This pair of functions came from an AI assistant. Review it and fix every problem you find: `save_notes(path, lines)` writes one note per line and `load_notes(path)` returns the notes as a list of strings (without newlines and without a bogus empty last item). Use the `path` that is passed in, and make sure files are always closed.",
    starter: r`def save_notes(path, lines):
    f = open("notes.txt", "w")
    for line in lines:
        f.write(line + "\n")

def load_notes(path):
    f = open("notes.txt")
    return f.read().split("\n")
`,
    check: r`import builtins, os
_path = "/tmp/pylens_notes_check.txt"
_opened = []
_real_open = builtins.open
def _spy(*a, **k):
    f = _real_open(*a, **k)
    _opened.append(f)
    return f
builtins.open = _spy
try:
    save_notes(_path, ["buy milk", "call Asha"])
    _loaded = load_notes(_path)
finally:
    builtins.open = _real_open
assert all(f.closed for f in _opened), "every file you open must be closed (use a with block)"
assert os.path.exists(_path), "save_notes must write to the path it was given"
assert _loaded == ["buy milk", "call Asha"], "load_notes should return ['buy milk', 'call Asha'], got %r" % (_loaded,)
save_notes(_path, [])
assert load_notes(_path) == [], "no notes should load as an empty list"
os.remove(_path)
`,
    solution: r`def save_notes(path, lines):
    with open(path, "w", encoding="utf-8") as f:
        for line in lines:
            f.write(line + "\n")

def load_notes(path):
    with open(path, encoding="utf-8") as f:
        return f.read().splitlines()
`,
    hints: ["List the problems: which path is used? Are files closed? What does `split('\\n')` leave at the end?", "`with open(path, ...) as f:` closes the file automatically.", "`splitlines()` does not create an empty last item."],
    explanation: "Three problems: a hard-coded file name ignoring the parameter, files that are never closed (data may stay unwritten), and `split('\\n')` leaving an empty string after the final newline. `with` plus `splitlines()` fixes all of them.",
  },
  {
    id: 'ex-json-report', title: 'JSON that understands dates and sets', kind: 'exercise', level: 'intermediate', topic: 'files-serialization',
    prompt: "Write `dump_report(data)` returning a JSON string (indented by 2 spaces, keys sorted). `datetime.date` and `datetime.datetime` values become ISO text (`'2025-01-05'`) and sets become sorted lists. Any other unsupported type should raise `TypeError`.",
    starter: r`import json

def dump_report(data):
    return json.dumps(data)
`,
    check: r`import json, datetime
_data = {"b": 1, "a": {"when": datetime.date(2025, 1, 5), "tags": {"y", "x"}}, "t": datetime.datetime(2025, 1, 5, 8, 30)}
_text = dump_report(_data)
assert isinstance(_text, str), "dump_report should return a string"
assert json.loads(_text) == {"b": 1, "a": {"when": "2025-01-05", "tags": ["x", "y"]}, "t": "2025-01-05T08:30:00"}, "dates become ISO text, sets become sorted lists"
assert _text.index('"a"') < _text.index('"b"'), "keys must be sorted"
assert "\n" in _text and '  "a"' in _text, "output must be indented by 2 spaces"
try:
    dump_report({"x": object()})
except TypeError:
    pass
else:
    raise AssertionError("an unsupported type should raise TypeError")
`,
    solution: r`import json
import datetime

def _default(obj):
    if isinstance(obj, (datetime.date, datetime.datetime)):
        return obj.isoformat()
    if isinstance(obj, (set, frozenset)):
        return sorted(obj)
    raise TypeError("cannot serialise %s" % type(obj).__name__)

def dump_report(data):
    return json.dumps(data, indent=2, sort_keys=True, default=_default)
`,
    hints: ["`json.dumps` has `indent`, `sort_keys` and `default` parameters.", "`default` is a function called for objects JSON cannot handle; return a JSON-friendly replacement.", "Inside `default`, return `obj.isoformat()` for dates, `sorted(obj)` for sets, and `raise TypeError` otherwise."],
    explanation: "JSON only knows dict, list, str, numbers, bool and null. A `default` hook converts everything else, and raising `TypeError` for the rest keeps failures loud instead of silently losing data.",
  },
  {
    id: 'ex-review-duplicates', title: 'Review: slow duplicate finder', kind: 'review', level: 'intermediate', topic: 'concurrency-performance',
    prompt: "`find_duplicates(items)` returns each item that appears more than once (each reported once, in order of first appearance). It is correct but becomes painfully slow on large lists because it compares every pair. Rewrite it so it makes a single pass using hashing. Behaviour must stay identical.",
    starter: r`def find_duplicates(items):
    result = []
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if items[i] == items[j] and items[i] not in result:
                result.append(items[i])
    return result
`,
    check: r`from collections import Counter
assert find_duplicates([]) == [], "empty list"
assert find_duplicates([1, 2, 3]) == [], "no duplicates"
assert find_duplicates([3, 1, 3, 2, 1, 3]) == [3, 1], "expected [3, 1] (order of first appearance)"
assert find_duplicates(["a", "b", "a"]) == ["a"], "works with strings"

class _T:
    eqs = 0
    def __init__(self, v):
        self.v = v
    def __hash__(self):
        return hash(self.v)
    def __eq__(self, other):
        _T.eqs += 1
        return self.v == other.v

_vals = [(i * 37) % 701 for i in range(900)]
_c = Counter(_vals)
_expected, _seen = [], set()
for _v in _vals:
    if _c[_v] > 1 and _v not in _seen:
        _expected.append(_v)
        _seen.add(_v)
_items = [_T(v) for v in _vals]
_T.eqs = 0
_got = find_duplicates(_items)
assert [x.v for x in _got] == _expected, "wrong duplicates or wrong order on the larger list"
assert _T.eqs < 10 * len(_items), "still comparing items pairwise (%d comparisons for %d items); use a set or dict" % (_T.eqs, len(_items))
`,
    solution: r`def find_duplicates(items):
    counts = {}
    for item in items:
        counts[item] = counts.get(item, 0) + 1
    return [item for item, n in counts.items() if n > 1]
`,
    hints: ["The nested loops compare every pair: the work grows with the square of the list length.", "A dictionary (or Counter) lookup takes roughly constant time.", "Count each item once in a dict, then list the keys whose count is above 1 (dicts keep insertion order)."],
    explanation: "Two nested loops are O(n squared); counting in a dictionary is O(n). Because dicts remember insertion order, listing the keys with count > 1 also preserves first-appearance order.",
  },
  // ───────────────────────── oop ─────────────────────────
  {
    id: 'ex-stack-class', title: 'Build a Stack class', kind: 'exercise', level: 'beginner', topic: 'oop',
    prompt: "Write a class `Stack` with methods `push(item)`, `pop()`, `peek()` and `is_empty()`, and support `len(stack)`. `pop` and `peek` on an empty stack raise `IndexError`. Last in, first out.",
    starter: r`class Stack:
    pass
`,
    check: r`_s = Stack()
assert _s.is_empty() is True, "a new stack is empty"
assert len(_s) == 0, "len of a new stack is 0"
_s.push(1)
_s.push("two")
assert len(_s) == 2 and _s.is_empty() is False, "after two pushes len is 2"
assert _s.peek() == "two" and len(_s) == 2, "peek returns the top without removing it"
assert _s.pop() == "two" and _s.pop() == 1, "pop returns items in reverse order"
for _name in ("pop", "peek"):
    try:
        getattr(_s, _name)()
    except IndexError:
        pass
    else:
        raise AssertionError("%s() on an empty stack should raise IndexError" % _name)
_a, _b = Stack(), Stack()
_a.push(1)
assert len(_b) == 0, "each Stack needs its own storage (do not share a list between instances)"
`,
    solution: r`class Stack:
    def __init__(self):
        self._items = []

    def push(self, item):
        self._items.append(item)

    def pop(self):
        if not self._items:
            raise IndexError("pop from empty stack")
        return self._items.pop()

    def peek(self):
        if not self._items:
            raise IndexError("peek at empty stack")
        return self._items[-1]

    def is_empty(self):
        return not self._items

    def __len__(self):
        return len(self._items)
`,
    hints: ["Create the list in `__init__` (`self._items = []`), not at class level.", "A Python list already has `append` and `pop` that work at the end.", "Implement `__len__` so that `len(stack)` works."],
    explanation: "Instance state belongs in `__init__`; a list defined in the class body would be shared by all stacks. Special methods such as `__len__` let your class work with built-in functions.",
  },
  {
    id: 'ex-vector', title: 'A 2D vector with operators', kind: 'challenge', level: 'intermediate', topic: 'oop',
    prompt: "Write `Vector(x, y)` supporting: `v1 + v2`, `v * k` and `k * v` (k a number), `abs(v)` (the length), equality, and `repr` like `Vector(1, 2)`. Adding something that is not a Vector raises `TypeError`, and comparing a Vector with a non-Vector is simply `False`.",
    starter: r`class Vector:
    pass
`,
    check: r`_a, _b = Vector(1, 2), Vector(3, 4)
assert _a + _b == Vector(4, 6), "Vector(1, 2) + Vector(3, 4) should equal Vector(4, 6)"
assert repr(_a) == "Vector(1, 2)", "repr should be 'Vector(1, 2)', got %r" % repr(_a)
assert _a * 3 == Vector(3, 6), "Vector(1, 2) * 3 should be Vector(3, 6)"
assert 3 * _a == Vector(3, 6), "3 * Vector(1, 2) should work too (__rmul__)"
assert abs(_b) == 5.0, "abs(Vector(3, 4)) should be 5.0"
assert _a == Vector(1, 2) and _a != Vector(1, 3), "equality compares x and y"
assert (_a == 5) is False, "comparing with a non-Vector should be False, not an error"
try:
    _a + 1
except TypeError:
    pass
else:
    raise AssertionError("Vector + int should raise TypeError")
assert _a + _b == _b + _a, "addition is commutative"
`,
    solution: r`import math

class Vector:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __repr__(self):
        return "Vector(%r, %r)" % (self.x, self.y)

    def __add__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return Vector(self.x + other.x, self.y + other.y)

    def __mul__(self, k):
        if not isinstance(k, (int, float)):
            return NotImplemented
        return Vector(self.x * k, self.y * k)

    __rmul__ = __mul__

    def __abs__(self):
        return math.hypot(self.x, self.y)

    def __eq__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self):
        return hash((self.x, self.y))
`,
    hints: ["Each operator maps to a special method: `__add__`, `__mul__`, `__rmul__`, `__abs__`, `__eq__`, `__repr__`.", "Return `NotImplemented` (not raise) when the other operand is the wrong type; Python then raises TypeError for `+` and falls back to `False` for `==`.", "`__rmul__ = __mul__` makes `3 * v` work, and `math.hypot(x, y)` is the length."],
    explanation: "Returning `NotImplemented` tells Python 'I do not know how to do this', letting it try the other operand or produce the right error. That is how built-in types behave, and your class should match.",
  },
  // ───────────────────────── internals ─────────────────────────
  {
    id: 'ex-grid-alias', title: 'The grid whose rows move together', kind: 'debug', level: 'beginner', topic: 'internals',
    prompt: "`make_grid(rows, cols, fill=0)` should build a list of `rows` lists, each with `cols` copies of `fill`. After `g[0][0] = 1` only the top-left cell must change, but a whole column changes. Fix it.",
    starter: r`def make_grid(rows, cols, fill=0):
    return [[fill] * cols] * rows
`,
    check: r`_g = make_grid(2, 3)
assert _g == [[0, 0, 0], [0, 0, 0]], "make_grid(2, 3) should be two rows of three zeros"
_g[0][0] = 1
assert _g[1][0] == 0, "changing one cell changed another row: the rows must be separate lists"
assert _g == [[1, 0, 0], [0, 0, 0]], "only the top-left cell should be 1"
assert make_grid(0, 5) == [], "zero rows gives []"
assert make_grid(2, 2, ".") == [[".", "."], [".", "."]], "the fill value is used"
_h = make_grid(3, 1)
assert len({id(row) for row in _h}) == 3, "every row must be a different list object"
`,
    solution: r`def make_grid(rows, cols, fill=0):
    return [[fill] * cols for _ in range(rows)]
`,
    hints: ["Use the visualiser or `id(g[0]) == id(g[1])` to see whether rows are the same object.", "`[row] * 3` repeats a reference to the same list, it does not copy it.", "Use a comprehension so a new inner list is built for each row."],
    explanation: "Multiplying a list repeats references to the same inner list, so all rows are one object (aliasing). A comprehension runs `[fill] * cols` once per row and creates distinct lists.",
  },
  // ───────────────────────── testing ─────────────────────────
  {
    id: 'ex-slugify-tests', title: 'Write tests that catch bugs', kind: 'challenge', level: 'intermediate', topic: 'testing',
    prompt: "`slugify(text)` turns a title into a URL slug: `'  Hello,   World! '` becomes `'hello-world'`. The function is correct, but the test class `TestSlugify` has only one weak test. Add tests (methods starting with `test`) so that they still pass for the real function but FAIL for broken variants that forget to lowercase, forget to collapse repeated separators, leave stray hyphens at the ends, or drop digits.",
    starter: r`import re
import unittest

def slugify(text):
    return "-".join(re.findall(r"[a-z0-9]+", text.lower()))

class TestSlugify(unittest.TestCase):
    def test_simple_word(self):
        self.assertEqual(slugify("hello"), "hello")
`,
    check: r`import re, unittest

def _run(impl):
    g = globals()
    original = g["slugify"]
    g["slugify"] = impl
    try:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestSlugify)
        result = unittest.TestResult()
        suite.run(result)
        return result
    finally:
        g["slugify"] = original

def _good(text):
    return "-".join(re.findall(r"[a-z0-9]+", text.lower()))

_res = _run(_good)
assert _res.testsRun >= 3, "write at least 3 tests (found %d)" % _res.testsRun
assert _res.wasSuccessful(), "your tests fail on the correct slugify; fix the expectations"

_mutants = {
    "does not lowercase": lambda t: "-".join(re.findall(r"[a-zA-Z0-9]+", t)),
    "does not collapse repeated separators": lambda t: re.sub(r"[^a-z0-9]", "-", t.lower()),
    "leaves hyphens at the ends": lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()),
    "drops digits": lambda t: "-".join(re.findall(r"[a-z]+", t.lower())),
}
_alive = [name for name, impl in _mutants.items() if _run(impl).wasSuccessful()]
assert not _alive, "your tests did not notice these broken versions: " + ", ".join(_alive)
`,
    solution: r`import re
import unittest

def slugify(text):
    return "-".join(re.findall(r"[a-z0-9]+", text.lower()))

class TestSlugify(unittest.TestCase):
    def test_simple_word(self):
        self.assertEqual(slugify("hello"), "hello")

    def test_lowercases(self):
        self.assertEqual(slugify("Hello World"), "hello-world")

    def test_collapses_and_strips(self):
        self.assertEqual(slugify("  a   b  "), "a-b")
        self.assertEqual(slugify("Hello,   World!"), "hello-world")

    def test_keeps_digits(self):
        self.assertEqual(slugify("Python 3.12 rocks"), "python-3-12-rocks")

    def test_empty(self):
        self.assertEqual(slugify(""), "")
`,
    hints: ["Think of one input that would expose each bug, e.g. capital letters for 'forgets to lowercase'.", "Surrounding spaces expose leftover hyphens; several spaces in a row expose missing collapsing.", "Add `test_` methods with `self.assertEqual(slugify('Python 3.12 rocks'), 'python-3-12-rocks')` and similar."],
    explanation: "A good test suite fails when the code is wrong. Trying deliberately broken variants (mutation testing) shows which behaviours your tests actually protect: each broken variant needs an input that distinguishes it from the right answer.",
  },
  // ───────────────────────── performance ─────────────────────────
  {
    id: 'ex-memo-fib', title: 'Make Fibonacci fast', kind: 'exercise', level: 'intermediate', topic: 'concurrency-performance',
    prompt: "`fib(n)` returns the n-th Fibonacci number (`fib(0)` is 0, `fib(1)` is 1) and raises `ValueError` for negative n. The naive version makes hundreds of thousands of calls for `fib(25)`. Make it fast so that `fib(25)` needs fewer than 200 calls (and `fib(90)` still works) without changing its result.",
    starter: r`def fib(n):
    if n < 0:
        raise ValueError("n must not be negative")
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)
`,
    check: r`assert [fib(i) for i in range(10)] == [0, 1, 1, 2, 3, 5, 8, 13, 21, 34], "the first ten Fibonacci numbers are wrong"
try:
    fib(-1)
except ValueError:
    pass
else:
    raise AssertionError("fib(-1) should raise ValueError")
_orig = fib
_n = [0]
def fib(n):
    _n[0] += 1
    return _orig(n)
try:
    _clear = getattr(_orig, "cache_clear", None)
    if _clear:
        _clear()
    _value = fib(25)
finally:
    fib = _orig
assert _value == 75025, "fib(25) should be 75025"
assert _n[0] < 200, "fib(25) made %d calls; remember results you have already computed" % _n[0]
assert fib(50) == 12586269025, "fib(50) should be 12586269025"
assert fib(90) == 2880067194370816120, "fib(90) should be 2880067194370816120"
`,
    solution: r`import functools

@functools.cache
def fib(n):
    if n < 0:
        raise ValueError("n must not be negative")
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)
`,
    hints: ["The same fib(k) is computed over and over; count the calls for fib(10).", "Store each result the first time you compute it (a dict, or a decorator from `functools`).", "`@functools.cache` above the def does exactly that."],
    explanation: "Memoisation trades a little memory for a huge speed-up: the call tree shrinks from exponential to linear. An iterative loop is an equally good answer.",
  },
  // ───────────────────────── stdlib ─────────────────────────
  {
    id: 'ex-days-until', title: 'Dates with datetime', kind: 'exercise', level: 'beginner', topic: 'stdlib',
    prompt: "Using the `datetime` module write `days_until(start, end)` that takes two ISO dates such as `'2024-02-27'` and returns the number of days from start to end (negative if end is earlier), and `weekday_name(iso_date)` returning the English day name such as `'Sunday'`.",
    starter: r`def days_until(start, end):
    pass

def weekday_name(iso_date):
    pass
`,
    check: r`assert days_until("2024-02-27", "2024-03-01") == 3, "2024 is a leap year: 27 Feb to 1 Mar is 3 days"
assert days_until("2023-02-27", "2023-03-01") == 2, "2023 is not a leap year: 2 days"
assert days_until("2025-12-31", "2026-01-01") == 1, "across a year boundary"
assert days_until("2025-05-05", "2025-05-05") == 0, "same day is 0"
assert days_until("2024-03-01", "2024-02-27") == -3, "going backwards is negative"
assert weekday_name("2025-01-05") == "Sunday", "5 January 2025 was a Sunday"
assert weekday_name("2000-02-29") == "Tuesday", "29 February 2000 was a Tuesday"
`,
    solution: r`from datetime import date

def days_until(start, end):
    return (date.fromisoformat(end) - date.fromisoformat(start)).days

def weekday_name(iso_date):
    return date.fromisoformat(iso_date).strftime("%A")
`,
    hints: ["`datetime.date.fromisoformat('2024-02-27')` parses the text.", "Subtracting two dates gives a `timedelta`; it has a `.days` attribute.", "`strftime('%A')` gives the full weekday name."],
    explanation: "Never count days by hand: leap years and month lengths are already handled by `datetime`. Subtracting dates yields a `timedelta`.",
  },
  {
    id: 'ex-review-eval', title: 'Review: a calculator that uses eval', kind: 'review', level: 'advanced', topic: 'stdlib',
    prompt: "A chat-bot feature lets users type arithmetic like `2 + 3 * 4`. `calc(expr)` uses `eval`, which would run ANY Python the user types (reading files, deleting data). Rewrite it so it only evaluates numbers with `+ - * / **`, unary minus/plus and parentheses, and raises `ValueError` for anything else (names, calls, strings, lists, bad syntax). Hint: the `ast` module.",
    starter: r`def calc(expr):
    return eval(expr)
`,
    check: r`assert calc("2 + 3 * 4") == 14, "calc('2 + 3 * 4') should be 14"
assert calc("(1+2)**2") == 9, "calc('(1+2)**2') should be 9"
assert calc("-5 + 2") == -3, "unary minus should work"
assert calc("7 / 2") == 3.5, "true division"
assert calc("  8 ") == 8, "surrounding spaces are fine"
assert calc("2.5 * 2") == 5.0, "floats are fine"
for _bad in ("__import__('os').getcwd()", "open('x')", "[1, 2]", "'a' * 3", "(lambda: 1)()", "x + 1", "1 +", "", "abs(-1)"):
    try:
        calc(_bad)
    except Exception as _e:
        assert isinstance(_e, ValueError), "%r should raise ValueError, got %s" % (_bad, type(_e).__name__)
    else:
        raise AssertionError("%r must be rejected with ValueError" % (_bad,))
`,
    solution: r`import ast
import operator

_BIN = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
        ast.Div: operator.truediv, ast.Pow: operator.pow}
_UN = {ast.USub: operator.neg, ast.UAdd: operator.pos}

def calc(expr):
    try:
        tree = ast.parse(expr.strip(), mode="eval")
    except SyntaxError as e:
        raise ValueError("not an arithmetic expression: %r" % (expr,)) from e

    def ev(node):
        if isinstance(node, ast.Expression):
            return ev(node.body)
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.BinOp) and type(node.op) in _BIN:
            return _BIN[type(node.op)](ev(node.left), ev(node.right))
        if isinstance(node, ast.UnaryOp) and type(node.op) in _UN:
            return _UN[type(node.op)](ev(node.operand))
        raise ValueError("not allowed in a calculation: %s" % type(node).__name__)

    return ev(tree)
`,
    hints: ["Never pass user text to `eval`. Parse it instead: `ast.parse(expr, mode='eval')` gives a tree you can inspect.", "Walk the tree recursively and only accept `ast.Constant` numbers, `ast.BinOp` with allowed operators and `ast.UnaryOp`.", "Map operator classes to functions from the `operator` module and `raise ValueError` for every other node (convert SyntaxError too)."],
    explanation: "`eval` executes arbitrary code, so it is a security hole. Parsing to an AST and evaluating only a whitelist of node types gives a calculator with no side effects. (A production version would also cap the size of exponents.)",
  },
  // ───────────────────────── algorithms ─────────────────────────
  {
    id: 'ex-binary-search', title: 'Binary search', kind: 'exercise', level: 'intermediate', topic: 'algorithms',
    prompt: "Write `binary_search(items, target)` for a list sorted in ascending order. Return an index where `target` sits, or -1 if absent. It must be fast: on 1024 items it may look at only a handful of elements, so do not scan the list, use `in` or `.index()`.",
    starter: r`def binary_search(items, target):
    for i in range(len(items)):
        if items[i] == target:
            return i
    return -1
`,
    check: r`class _Probe(list):
    reads = 0
    def __getitem__(self, i):
        _Probe.reads += 1
        return list.__getitem__(self, i)
    def __iter__(self):
        raise AssertionError("do not iterate over the list; binary search jumps to the middle")
    def __contains__(self, x):
        raise AssertionError("do not use 'in'; it scans the whole list")
    def index(self, *a):
        raise AssertionError("do not use .index(); it scans the whole list")

assert binary_search([], 1) == -1, "empty list gives -1"
assert binary_search([5], 5) == 0 and binary_search([5], 4) == -1, "single element"
_small = [1, 3, 5, 7, 9, 11]
for _i, _v in enumerate(_small):
    assert binary_search(_small, _v) == _i, "binary_search(%r, %r) should be %d" % (_small, _v, _i)
for _v in (0, 4, 12):
    assert binary_search(_small, _v) == -1, "%d is not in the list" % _v
_big = _Probe(range(0, 2048, 2))
for _t in (0, 2046, 1000, 512, 7, -4, 5000):
    _Probe.reads = 0
    _idx = binary_search(_big, _t)
    if _t % 2 == 0 and 0 <= _t <= 2046:
        assert _idx != -1 and list.__getitem__(_big, _idx) == _t, "wrong index for %d" % _t
    else:
        assert _idx == -1, "%d is absent, expected -1" % _t
    assert _Probe.reads <= 20, "looked at %d elements to find %d; binary search needs about 10" % (_Probe.reads, _t)
_dups = [1, 2, 2, 2, 3]
assert _dups[binary_search(_dups, 2)] == 2, "with duplicates any matching index is fine"
`,
    solution: r`def binary_search(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        value = items[mid]
        if value == target:
            return mid
        if value < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
`,
    hints: ["Keep two indexes, `low` and `high`, that bound where the target can still be.", "Look at the middle element: equal means done; smaller means the target is to the right; larger means to the left.", "Move `low = mid + 1` or `high = mid - 1` and loop while `low <= high`; return -1 when the range is empty."],
    explanation: "Each step halves the search range, so 1024 items need about 10 looks instead of up to 1024. It only works because the list is sorted.",
  },
  {
    id: 'ex-two-sum', title: 'Two numbers that add up', kind: 'challenge', level: 'intermediate', topic: 'algorithms',
    prompt: "Write `two_sum(nums, target)` returning a tuple `(i, j)` with `i < j` and `nums[i] + nums[j] == target`, or `None` if no pair exists. The same position cannot be used twice. Any valid pair is accepted.",
    starter: r`def two_sum(nums, target):
    pass
`,
    check: r`def _valid(nums, target, res):
    if res is None:
        return False
    i, j = res
    return 0 <= i < j < len(nums) and nums[i] + nums[j] == target

def _exists(nums, target):
    return any(nums[i] + nums[j] == target for i in range(len(nums)) for j in range(i + 1, len(nums)))

_cases = [([2, 7, 11, 15], 9), ([3, 3], 6), ([1, 2, 3], 7), ([4], 8), ([], 0), ([-3, 4, 3, 90], 0), ([0, 4, 0], 0), ([5, 75, 25], 100), ([1, 5, 5, 1], 10)]
for _nums, _t in _cases:
    _res = two_sum(list(_nums), _t)
    if _exists(_nums, _t):
        assert _valid(_nums, _t, _res), "two_sum(%r, %r) should find a valid pair, got %r" % (_nums, _t, _res)
    else:
        assert _res is None, "two_sum(%r, %r) has no pair, expected None, got %r" % (_nums, _t, _res)
_big = list(range(0, 6000, 3))
assert _valid(_big, 5994 + 5991, two_sum(_big, 5994 + 5991)), "large list: pair of the two biggest"
assert two_sum(_big, 1) is None, "large list: no pair adds to 1"
`,
    solution: r`def two_sum(nums, target):
    seen = {}
    for j, n in enumerate(nums):
        i = seen.get(target - n)
        if i is not None:
            return (i, j)
        seen[n] = j
    return None
`,
    hints: ["For each number you need `target - number` to have appeared earlier.", "A dictionary from value to index answers 'have I seen this value?' instantly.", "Check the dictionary first, then store the current number, so one position is never paired with itself."],
    explanation: "Remembering what you have seen turns a double loop into a single pass. Checking before storing prevents using the same element twice.",
  },
  {
    id: 'ex-merge-intervals', title: 'Merge overlapping intervals', kind: 'challenge', level: 'advanced', topic: 'algorithms',
    prompt: "Write `merge_intervals(intervals)` taking `[start, end]` pairs in any order and returning a new sorted list of merged `[start, end]` lists. Intervals that overlap or touch (`[1, 2]` and `[2, 3]`) are merged. The input must not be modified.",
    starter: r`def merge_intervals(intervals):
    pass
`,
    check: r`_inp = [[8, 10], [1, 3], [2, 6], [15, 18]]
_copy = [list(x) for x in _inp]
_out = merge_intervals(_inp)
assert _inp == _copy, "the input list must not be modified"
assert [list(x) for x in _out] == [[1, 6], [8, 10], [15, 18]], "expected [[1, 6], [8, 10], [15, 18]], got %r" % (_out,)
assert [list(x) for x in merge_intervals([[1, 2], [2, 3]])] == [[1, 3]], "touching intervals merge"
assert merge_intervals([]) == [], "empty input"
assert [list(x) for x in merge_intervals([[5, 5]])] == [[5, 5]], "a single interval"
assert [list(x) for x in merge_intervals([[1, 10], [2, 3], [4, 5]])] == [[1, 10]], "an interval fully inside another"
assert [list(x) for x in merge_intervals([[4, 5], [1, 2], [3, 3]])] == [[1, 2], [3, 3], [4, 5]], "gaps stay separate; order is by start"
`,
    solution: r`def merge_intervals(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
`,
    hints: ["Sort by start first; then you only ever compare with the last merged interval.", "If the next start is at most the last end they overlap: extend with `max` of the ends.", "Build new `[start, end]` lists instead of editing the caller's lists."],
    explanation: "Sorting makes overlaps adjacent, so one pass with the last merged interval is enough. Using `max` for the end handles an interval that sits fully inside another.",
  },
  // ───────────────────────── data analysis ─────────────────────────
  {
    id: 'ex-revenue-by-region', title: 'Revenue by region with pandas', kind: 'exercise', level: 'intermediate', topic: 'data-analysis',
    prompt: "A DataFrame has columns `region`, `units` and `unit_price`. Write `revenue_by_region(df)` returning a pandas Series: total revenue (`units * unit_price`) per region, indexed by region and sorted from highest to lowest. Do not add columns to the DataFrame you are given.",
    starter: r`import pandas as pd

def revenue_by_region(df):
    pass
`,
    check: r`import pandas as pd
_df = pd.DataFrame({"region": ["West", "North", "West", "East", "North"], "units": [2, 17, 5, 1, 3], "unit_price": [24.0, 2.5, 10.0, 99.0, 4.0]})
_cols = list(_df.columns)
_r = revenue_by_region(_df)
assert isinstance(_r, pd.Series), "return a pandas Series, got %s" % type(_r).__name__
assert list(_df.columns) == _cols, "do not add columns to the caller's DataFrame"
assert list(_r.index) == ["East", "West", "North"], "expected order East, West, North, got %r" % list(_r.index)
assert abs(_r["West"] - 98.0) < 1e-9, "West: 2*24 + 5*10 = 98"
assert abs(_r["North"] - 54.5) < 1e-9, "North: 17*2.5 + 3*4 = 54.5"
_df2 = pd.DataFrame({"region": ["A", "B"], "units": [1, 10], "unit_price": [5.0, 1.0]})
assert list(revenue_by_region(_df2).index) == ["B", "A"], "must sort by revenue, not by name (B=10 beats A=5)"
`,
    solution: r`import pandas as pd

def revenue_by_region(df):
    revenue = df["units"] * df["unit_price"]
    return revenue.groupby(df["region"]).sum().sort_values(ascending=False)
`,
    hints: ["`df['units'] * df['unit_price']` multiplies row by row and gives a Series.", "`series.groupby(df['region']).sum()` adds the revenues per region.", "Finish with `.sort_values(ascending=False)`."],
    explanation: "Computing the revenue as a separate Series avoids modifying the caller's DataFrame, and grouping by another column's values keeps the function free of side effects.",
  },
  {
    id: 'ex-top-n', title: 'Top scorers (the sort that does nothing)', kind: 'debug', level: 'intermediate', topic: 'data-analysis',
    prompt: "`top_n(df, n)` should return the `n` rows with the highest `score`, best first. It returns the first rows instead. Fix it.",
    starter: r`import pandas as pd

def top_n(df, n):
    df.sort_values("score", ascending=False)
    return df.head(n)
`,
    check: r`import pandas as pd
_df = pd.DataFrame({"name": ["a", "b", "c", "d"], "score": [5, 9, 7, 1]})
_t = top_n(_df, 2)
assert list(_t["name"]) == ["b", "c"], "top 2 should be b (9) then c (7), got %r" % list(_t["name"])
assert list(top_n(_df, 10)["name"]) == ["b", "c", "a", "d"], "asking for more rows than exist returns all, best first"
_df2 = pd.DataFrame({"name": ["x", "y", "z"], "score": [1.5, 8.5, 3.0]})
assert list(top_n(_df2, 1)["name"]) == ["y"], "top 1 of the second table should be y"
assert list(top_n(_df2, 0)["name"]) == [], "n = 0 returns no rows"
`,
    solution: r`import pandas as pd

def top_n(df, n):
    return df.sort_values("score", ascending=False).head(n)
`,
    hints: ["Print the result of `sort_values` inside the function: does `df` itself change?", "Most pandas methods return a new object and leave the original untouched.", "Chain it: `df.sort_values(...).head(n)`, or assign the sorted result first."],
    explanation: "`sort_values` returns a new sorted DataFrame; calling it without using the result throws the work away. The same applies to most pandas methods (`drop`, `fillna`, `rename`...).",
  },
  {
    id: 'ex-zscore', title: 'Standardise with NumPy', kind: 'exercise', level: 'intermediate', topic: 'data-analysis',
    prompt: "Write `zscore(values)` returning a NumPy array where each value is `(x - mean) / std` (population standard deviation, i.e. `np.std` default). Accept a list or an array. If all values are equal (std is 0) return an array of zeros of the same length instead of NaN.",
    starter: r`import numpy as np

def zscore(values):
    pass
`,
    check: r`import numpy as np
_z = zscore([1, 2, 3, 4, 5])
assert isinstance(_z, np.ndarray), "return a NumPy array"
assert abs(_z.mean()) < 1e-9, "the mean of z-scores should be 0"
assert abs(_z.std() - 1.0) < 1e-9, "the standard deviation of z-scores should be 1"
assert abs(_z[0] - (-2 ** 0.5)) < 1e-9, "zscore([1..5])[0] should be -sqrt(2)"
_c = zscore(np.array([7.0, 7.0, 7.0]))
assert _c.shape == (3,) and not np.isnan(_c).any() and (_c == 0).all(), "constant input should give zeros, not NaN"
_w = zscore([10, 20])
assert np.allclose(_w, [-1.0, 1.0]), "zscore([10, 20]) should be [-1, 1]"
`,
    solution: r`import numpy as np

def zscore(values):
    arr = np.asarray(values, dtype=float)
    std = arr.std()
    if std == 0:
        return np.zeros_like(arr)
    return (arr - arr.mean()) / std
`,
    hints: ["`np.asarray(values, dtype=float)` accepts lists and arrays.", "Arithmetic on whole arrays needs no loop: `(arr - arr.mean()) / arr.std()`.", "Check `std == 0` before dividing and return `np.zeros_like(arr)`."],
    explanation: "NumPy applies arithmetic to every element at once (vectorisation). Guarding the zero-variance case avoids a division by zero producing NaN.",
  },
  // ───────────────────────── statistics ─────────────────────────
  {
    id: 'ex-summary-stats', title: 'Summary statistics from scratch', kind: 'exercise', level: 'beginner', topic: 'statistics',
    prompt: "Write `summary_stats(values)` returning a dict with keys `'mean'`, `'median'`, `'variance'` and `'stdev'`. Variance and standard deviation are the SAMPLE versions (divide by n - 1). Fewer than 2 values raises `ValueError`.",
    starter: r`def summary_stats(values):
    pass
`,
    check: r`import math
_s = summary_stats([2, 4, 4, 4, 5, 5, 7, 9])
assert isinstance(_s, dict), "return a dict"
assert set(_s) >= {"mean", "median", "variance", "stdev"}, "missing keys, got %r" % sorted(_s)
assert math.isclose(_s["mean"], 5.0), "mean should be 5.0"
assert math.isclose(_s["median"], 4.5), "median should be 4.5 (average of the two middle values)"
assert math.isclose(_s["variance"], 32 / 7), "sample variance should be 32/7 (divide by n - 1)"
assert math.isclose(_s["stdev"], (32 / 7) ** 0.5), "stdev is the square root of the variance"
_t = summary_stats([1.5, 2.5, 10])
assert math.isclose(_t["mean"], 14 / 3) and math.isclose(_t["median"], 2.5), "second data set: mean 14/3, median 2.5"
assert math.isclose(_t["variance"], 21.583333333333332), "second data set: variance"
_u = summary_stats([3, 1, 2])
assert _u["median"] == 2, "median of an unsorted odd-length list is the middle value after sorting"
try:
    summary_stats([5])
except ValueError:
    pass
else:
    raise AssertionError("one value cannot have a sample variance: raise ValueError")
`,
    solution: r`def summary_stats(values):
    n = len(values)
    if n < 2:
        raise ValueError("need at least two values")
    ordered = sorted(values)
    mean = sum(ordered) / n
    mid = n // 2
    median = ordered[mid] if n % 2 else (ordered[mid - 1] + ordered[mid]) / 2
    variance = sum((x - mean) ** 2 for x in ordered) / (n - 1)
    return {"mean": mean, "median": median, "variance": variance, "stdev": variance ** 0.5}
`,
    hints: ["Sort a copy of the values before taking the median.", "Even count: average the two middle values; odd count: take the middle one.", "Variance is the sum of squared distances from the mean, divided by `n - 1`."],
    explanation: "The sample variance divides by n - 1 (Bessel's correction) because the mean was estimated from the same data. The median needs sorted data and a special case for even counts.",
  },
  // ───────────────────────── machine learning ─────────────────────────
  {
    id: 'ex-scale-leakage', title: 'Data leakage in scaling', kind: 'debug', level: 'intermediate', topic: 'machine-learning',
    prompt: "`standardise(train, test)` rescales both lists with `(x - mean) / std`. The statistics must come from the TRAINING data only, otherwise information about the test set leaks into the model. The code below computes them from both. Fix it. Use the population standard deviation, and raise `ValueError` if the training std is 0.",
    starter: r`def standardise(train, test):
    everything = train + test
    mean = sum(everything) / len(everything)
    std = (sum((x - mean) ** 2 for x in everything) / len(everything)) ** 0.5
    return [(x - mean) / std for x in train], [(x - mean) / std for x in test]
`,
    check: r`import math
_tr, _te = standardise([1, 2, 3, 4, 5], [10])
_std = 2 ** 0.5
assert math.isclose(_te[0], 7 / _std), "the test value 10 should be (10 - 3) / sqrt(2): use the TRAIN mean and std only (got %r)" % _te[0]
assert math.isclose(_tr[0], -2 / _std) and math.isclose(sum(_tr), 0, abs_tol=1e-9), "training values should be centred on the training mean"
_tr2, _te2 = standardise([10, 20], [0, 30])
assert _tr2 == [-1.0, 1.0], "train [10, 20] gives [-1, 1]"
assert _te2 == [-3.0, 3.0], "test [0, 30] uses mean 15, std 5: [-3, 3]"
try:
    standardise([4, 4, 4], [1])
except ValueError:
    pass
else:
    raise AssertionError("a training set with no spread should raise ValueError")
`,
    solution: r`def standardise(train, test):
    mean = sum(train) / len(train)
    std = (sum((x - mean) ** 2 for x in train) / len(train)) ** 0.5
    if std == 0:
        raise ValueError("training data has no spread")
    return [(x - mean) / std for x in train], [(x - mean) / std for x in test]
`,
    hints: ["Which numbers should a real model be allowed to know when it is trained?", "The test set stands for future data you have not seen yet.", "Compute `mean` and `std` from `train` only, then apply them to both lists."],
    explanation: "Fitting preprocessing on all the data lets test information influence training, which makes validation scores look better than real-world performance. Fit on train, then only transform test.",
  },
]

export const PROJECTS: Project[] = [
  // ─────────────────────────────── 1. expense tracker ───────────────────────────────
  {
    id: 'proj-expense-tracker', title: 'Expense tracker', level: 'beginner', topic: 'data-structures',
    summary: 'A small program that groups personal expenses by category and month, finds the biggest items and flags categories over budget. Two files: a module of functions plus a dataclass, and a main script.',
    outcome: 'You can read, run and extend a two-file program: a dataclass for records, helper functions in a module, and a main script that builds a report. You have also watched dictionaries accumulate totals step by step.',
    main: 'main.py', data: [],
    files: [
      { name: 'expenses.py', text: r`"""Helpers for a tiny expense tracker."""
from dataclasses import dataclass
from collections import defaultdict


@dataclass(frozen=True)
class Expense:
    day: str          # ISO date, e.g. "2025-03-14"
    category: str
    amount: float
    note: str = ""

    @property
    def month(self):
        return self.day[:7]


def total(expenses):
    return sum(e.amount for e in expenses)


def by_category(expenses):
    """Total per category, biggest first."""
    totals = defaultdict(float)
    for e in expenses:
        totals[e.category] += e.amount
    return dict(sorted(totals.items(), key=lambda kv: kv[1], reverse=True))


def by_month(expenses):
    totals = defaultdict(float)
    for e in expenses:
        totals[e.month] += e.amount
    return dict(sorted(totals.items()))


def biggest(expenses, n=3):
    return sorted(expenses, key=lambda e: e.amount, reverse=True)[:n]


def over_budget(expenses, budgets):
    """Categories whose total exceeds the budget: {category: (spent, budget)}."""
    spent = by_category(expenses)
    return {c: (spent[c], limit) for c, limit in budgets.items() if spent.get(c, 0) > limit}
` },
      { name: 'main.py', text: r`from expenses import Expense, total, by_category, by_month, biggest, over_budget

EXPENSES = [
    Expense("2025-01-03", "Rent", 800.00, "January rent"),
    Expense("2025-01-05", "Groceries", 62.40),
    Expense("2025-01-12", "Transport", 35.00, "Monthly pass"),
    Expense("2025-01-20", "Groceries", 48.15),
    Expense("2025-02-03", "Rent", 800.00, "February rent"),
    Expense("2025-02-07", "Groceries", 91.30),
    Expense("2025-02-14", "Dining", 74.50, "Dinner out"),
    Expense("2025-02-21", "Transport", 35.00, "Monthly pass"),
    Expense("2025-03-03", "Rent", 800.00, "March rent"),
    Expense("2025-03-09", "Dining", 120.00, "Birthday"),
    Expense("2025-03-18", "Groceries", 55.80),
]

BUDGETS = {"Groceries": 150, "Dining": 100, "Transport": 60}

print("Total spent:", f"{total(EXPENSES):.2f}")

print("\nBy category")
for category, amount in by_category(EXPENSES).items():
    print(f"  {category:<10}{amount:>9.2f}")

print("\nBy month")
for month, amount in by_month(EXPENSES).items():
    print(f"  {month}  {amount:>9.2f}")

print("\nThree biggest expenses")
for e in biggest(EXPENSES):
    print(f"  {e.day}  {e.category:<10}{e.amount:>8.2f}  {e.note}")

print("\nOver budget")
for category, (spent, limit) in over_budget(EXPENSES, BUDGETS).items():
    print(f"  {category}: spent {spent:.2f} of {limit}")
` },
    ],
    steps: [
      { title: 'Run it and read the report', text: 'Open both files in the workbench and run main.py. Match each section of the output to the print loop in main.py that produced it.' },
      { title: 'Watch a dictionary fill up', text: 'Step into by_category() and watch `totals` grow one expense at a time. Notice that defaultdict creates a 0.0 the first time it sees a category.', example: 'py-dict' },
      { title: 'See the dataclass at work', text: 'Pause at an `Expense(...)` call and look at the object it creates. Find where `month` is computed, and why it is a property rather than a stored field.', example: 'py-class' },
      { title: 'Change the data, not the code', text: 'Add a Dining expense of 40.00 in February, rerun, and see which budget line changes. Then lower the Groceries budget to 100 and see what appears.' },
      { title: 'Extend it', text: 'Add a function `average_per_month(expenses)` to expenses.py and print it in main.py. For a harder variant, practise grouping with the anagram challenge.', exercise: 'ex-group-anagrams' },
    ],
  },
  // ─────────────────────────────── 2. text statistics ───────────────────────────────
  {
    id: 'proj-text-stats', title: 'Text statistics toolkit', level: 'intermediate', topic: 'testing',
    summary: 'A module of text-analysis functions (word frequencies, longest word, sentence length, vocabulary richness), a main script that prints a report, and a unittest file that tests the module.',
    outcome: 'You have a small tested library and a script that uses it, and you have seen how a test file imports the same module the program uses.',
    main: 'main.py', data: [],
    files: [
      { name: 'textstats.py', text: r`"""Small text-analysis helpers."""
import re
from collections import Counter

STOP_WORDS = {"the", "a", "an", "and", "or", "of", "to", "in", "is", "it", "that", "for", "on", "with", "as", "was", "are", "be"}


def words(text):
    """Lower-case words; apostrophes inside a word are kept."""
    return re.findall(r"[a-z]+(?:'[a-z]+)?", text.lower())


def sentences(text):
    return [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]


def word_frequencies(text, ignore_stop_words=True):
    ws = words(text)
    if ignore_stop_words:
        ws = [w for w in ws if w not in STOP_WORDS]
    return Counter(ws)


def top_words(text, n=5):
    """The n most common words as (word, count); ties are sorted alphabetically."""
    freq = word_frequencies(text)
    return sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))[:n]


def longest_word(text):
    ws = words(text)
    return max(ws, key=len) if ws else ""


def average_sentence_length(text):
    """Average number of words per sentence (0.0 for empty text)."""
    sents = sentences(text)
    if not sents:
        return 0.0
    return sum(len(words(s)) for s in sents) / len(sents)


def lexical_diversity(text):
    """Share of distinct words among all words (1.0 means no word repeats)."""
    ws = words(text)
    return len(set(ws)) / len(ws) if ws else 0.0
` },
      { name: 'main.py', text: r`from textstats import (words, sentences, top_words, longest_word,
                       average_sentence_length, lexical_diversity)

SAMPLE = """Python is a language that rewards curiosity. You can start with a few lines
and build something useful. Small programs teach big ideas! Is it hard to learn
Python? It is easier than most people expect, and the community is friendly."""

print("Words:", len(words(SAMPLE)))
print("Sentences:", len(sentences(SAMPLE)))
print("Longest word:", longest_word(SAMPLE))
print(f"Average sentence length: {average_sentence_length(SAMPLE):.1f} words")
print(f"Lexical diversity: {lexical_diversity(SAMPLE):.2f}")

print("\nTop words (stop words removed)")
for word, count in top_words(SAMPLE, 5):
    print(f"  {word:<10}{'#' * count} {count}")
` },
      { name: 'test_text.py', text: r`import unittest
from textstats import words, sentences, top_words, longest_word, average_sentence_length, lexical_diversity


class TestTextStats(unittest.TestCase):
    def test_words_lowercases_and_keeps_apostrophes(self):
        self.assertEqual(words("It's Fine, ok?"), ["it's", "fine", "ok"])

    def test_sentences(self):
        self.assertEqual(sentences("One. Two! Three?"), ["One", "Two", "Three"])

    def test_top_words_ignores_stop_words_and_breaks_ties_alphabetically(self):
        self.assertEqual(top_words("the cat and the dog and the cat", 2), [("cat", 2), ("dog", 1)])

    def test_longest_word(self):
        self.assertEqual(longest_word("a bb ccc"), "ccc")
        self.assertEqual(longest_word(""), "")

    def test_average_sentence_length(self):
        self.assertEqual(average_sentence_length("One two. Three four five six."), 3.0)
        self.assertEqual(average_sentence_length(""), 0.0)

    def test_lexical_diversity(self):
        self.assertEqual(lexical_diversity("a a b b"), 0.5)


if __name__ == "__main__":
    unittest.main()
` },
    ],
    steps: [
      { title: 'Run the report', text: 'Run main.py and compare the numbers with the sample text. Count the sentences yourself: do you agree with the program?' },
      { title: 'Follow one function', text: 'Step into top_words() and watch the Counter being built, then see how the sort key `(-count, word)` orders ties.', example: 'py-comp' },
      { title: 'Run the tests', text: 'Open test_text.py and run it. Every test calls the same module that main.py uses. Break something in textstats.py (for example change `n` slicing in top_words) and see which test fails first.', example: 'py-tests-logging' },
      { title: 'Add a test before a feature', text: 'Write a test for a new function `shortest_word(text)` in test_text.py, watch it fail, then implement the function in textstats.py until it passes. To practise writing strong tests, try the slugify challenge.', exercise: 'ex-slugify-tests' },
    ],
  },
  // ─────────────────────────────── 3. sales analysis ───────────────────────────────
  {
    id: 'proj-sales-pandas', title: 'Sales analysis with pandas', level: 'intermediate', topic: 'data-analysis',
    summary: 'A module that loads the bundled orders.csv with pandas, adds revenue, and answers business questions; a main script prints a summary and draws a Matplotlib bar chart.',
    outcome: 'You can load a CSV, derive columns, group and rank, and chart the result, with the analysis logic kept in a reusable module and the presentation in main.py.',
    main: 'main.py', data: ['orders.csv'],
    files: [
      { name: 'salesdata.py', text: r`"""Loading and summarising the orders dataset."""
import pandas as pd


def load_orders(path="orders.csv"):
    df = pd.read_csv(path, parse_dates=["date"])
    df["revenue"] = df["units"] * df["unit_price"]
    df["month"] = df["date"].dt.strftime("%Y-%m")
    return df


def revenue_by(df, column):
    """Total revenue per value of a column, biggest first."""
    return df.groupby(column)["revenue"].sum().sort_values(ascending=False)


def top_products(df, n=3):
    return revenue_by(df, "product").head(n)


def monthly_revenue(df):
    return df.groupby("month")["revenue"].sum()
` },
      { name: 'main.py', text: r`import matplotlib.pyplot as plt
from salesdata import load_orders, revenue_by, top_products, monthly_revenue

orders = load_orders()

print(f"{len(orders)} orders, {orders['revenue'].sum():,.2f} total revenue")
print()
print("Revenue by region")
print(revenue_by(orders, "region").round(2).to_string())
print()
print("Top products")
print(top_products(orders).round(2).to_string())
print()
print("Revenue by month")
print(monthly_revenue(orders).round(2).to_string())

by_region = revenue_by(orders, "region")
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.bar(by_region.index, by_region.values, color="#2f6fdb")
ax.set_title("Revenue by region")
ax.set_ylabel("Revenue")
plt.tight_layout()
plt.show()
` },
    ],
    steps: [
      { title: 'Run it and read the output', text: 'Run main.py. You should see three text tables and one bar chart. Which region earns the most, and which product is the best seller?' },
      { title: 'Inspect the DataFrame', text: 'Step to the line after `load_orders()` returns and open the DataFrame in the data view. Find the two columns the module added (`revenue`, `month`).', example: 'pd-basics' },
      { title: 'See group and aggregate', text: 'Step into revenue_by() and follow groupby, sum and sort_values. Compare with the pandas group example.', example: 'pd-groupby' },
      { title: 'Change the chart', text: 'Replace the bar chart with a monthly line chart of monthly_revenue(orders). Check the chart gallery example if you need chart syntax.', example: 'vz-charts' },
      { title: 'Practise the same skill', text: 'Write the grouping function yourself in this exercise, then come back and refactor salesdata.py.', exercise: 'ex-revenue-by-region' },
    ],
  },
  // ─────────────────────────────── 4. generator pipeline ───────────────────────────────
  {
    id: 'proj-generator-pipeline', title: 'Generator pipeline for log files', level: 'advanced', topic: 'advanced-language',
    summary: 'Chain generator functions into a lazy pipeline: read lines, parse them into records (collecting rejects), filter, and aggregate. Nothing is processed until the final step pulls data through.',
    outcome: 'You understand why generators are memory-friendly, how a pipeline of generators is driven by its last consumer, and how to find where a record is dropped.',
    main: 'main.py', data: [],
    files: [
      { name: 'pipeline.py', text: r`"""A lazy log-processing pipeline built from generator functions."""
from collections import defaultdict


def read_lines(text):
    """Yield non-empty, non-comment lines."""
    for line in text.splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            yield line


def parse(lines, rejects=None):
    """Turn 'DATE LEVEL SERVICE 120ms' into a dict. Bad lines go to rejects."""
    for line in lines:
        parts = line.split()
        try:
            date, level, service, latency = parts[0], parts[1], parts[2], parts[3]
            record = {"date": date, "level": level, "service": service,
                      "ms": int(latency.removesuffix("ms"))}
        except (IndexError, ValueError):
            if rejects is not None:
                rejects.append(line)
            continue
        yield record


def only(records, **conditions):
    """Keep records where every given field equals the given value."""
    for record in records:
        if all(record[key] == value for key, value in conditions.items()):
            yield record


def slower_than(records, threshold_ms):
    for record in records:
        if record["ms"] > threshold_ms:
            yield record


def summarise(records):
    """Consume the pipeline: count and average latency per service."""
    count = defaultdict(int)
    total = defaultdict(int)
    for record in records:
        count[record["service"]] += 1
        total[record["service"]] += record["ms"]
    return {s: (count[s], total[s] / count[s]) for s in sorted(count)}
` },
      { name: 'main.py', text: r`from pipeline import read_lines, parse, only, slower_than, summarise

LOG = """
# date level service latency
2025-03-01 INFO auth 120ms
2025-03-01 ERROR payments 950ms
2025-03-01 INFO payments 310ms
2025-03-02 INFO auth 95ms
this line is garbage
2025-03-02 ERROR auth 1300ms
2025-03-02 INFO search 45ms
2025-03-03 ERROR search abc
2025-03-03 ERROR payments 1750ms
"""

rejects = []
records = parse(read_lines(LOG), rejects)           # nothing runs yet
print("Pipeline object:", type(records).__name__)

errors = only(records, level="ERROR")
slow_errors = slower_than(errors, 500)
summary = summarise(slow_errors)                    # this pulls data through every stage

print("Slow errors per service (count, average ms)")
for service, (n, avg) in summary.items():
    print(f"  {service:<9}{n} x {avg:7.1f}")

print(f"\nRejected lines ({len(rejects)}):")
for line in rejects:
    print("  ", line)
` },
    ],
    steps: [
      { title: 'Run it and notice what is lazy', text: 'Run main.py. The first print shows a generator object, not a list: no log line has been parsed at that point.' },
      { title: 'Step through the pull', text: 'Step through the call to summarise() and watch execution jump back into slower_than, only, parse and read_lines for every record, then pause again. Each generator frame resumes where it yielded.' },
      { title: 'Find where a line is dropped', text: 'Set your attention on the line `2025-03-03 ERROR search abc`. Follow it to parse() and see why the except branch sends it to `rejects` instead of yielding it.' },
      { title: 'Add a stage', text: 'Write a generator `batches(records, size)` in pipeline.py that yields lists of records, or practise the technique first with the chunked exercise.', exercise: 'ex-chunked' },
    ],
  },
]
