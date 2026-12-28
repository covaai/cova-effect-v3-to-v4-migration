# Phase 2: decide the rules, and what "done" means

**Ends when** `migration/ledger.md` answers every question below, and `node migration/tools/done.mjs migration/done.json` runs and prints one line for each check, with nothing VERIFIED by accident.

Every one of these questions comes up again in the middle of the work, from several people at once. Answered beforehand, they get the same answer everywhere.

## The questions, and the usual answers

Take "May behaviour change?" first. Most of the plan hangs on it. One question settles each case: who outside this code reads it?

| Question | Usual answer | Why |
|---|---|---|
| One pull request or several? | One for each group of code that hands Effect values to each other. In most codebases that is all of it | Values of version 3 and 4 do not mix. Only code that meets the rest through JSON or plain promises can move on its own |
| Both versions side by side, through a package alias? | Only for such a separate group, and only for days | Two runtimes mean two of everything: connection pools, layers, error classes. The code that joins them is thrown away afterwards |
| May behaviour change? | Yes: take version 4's behaviour, and write each difference on a list with its reason | Keeping version 3's behaviour needs a layer of your own on top of the library, which you then look after for good, and which hides from a reader what the library does |
| What may not change? | What is stored, what clients you cannot update rely on, money, times, and who may see what | These are the places where a small difference is found late, by somebody else |
| Who decides a difference that nobody listed? | One named person, the same day | Otherwise each person decides it differently |
| May we improve the code on the way? | No. Faults that version 3 has too go on a list of their own | A reviewer can check "does the same as before". Nobody can check "does the same, and is also better" in thousands of files |
| Who owns what a taken-back codemod leaves? | A name, on the day it is taken back | Otherwise its places are on nobody's list |
| When do style changes come? | After the last count is zero, as codemods, or in a later pull request | Example: if hundreds of files say `Service.Default`, keep a static of that name on the new classes during the move, and rename it at the very end. Meanwhile main's changes still fit |

## What nobody may do to get a green line

Put this list into every brief. Each item makes the number fall and the code worse:

- a cast to `any` or `unknown`, `@ts-expect-error`, a lint rule switched off
- a stub, or a comment that explains why something wrong is fine
- a file of helpers that gives version 3's names back
- a test skipped, deleted or renamed, or its expected value changed, without a line on the list of differences

## The ledger

One file in the repository, `migration/ledger.md`, so that the next person or the next session can go on from it alone:

```markdown
# Move to Effect 4
Now: phase 5, count 07 (1,204 errors in 160 files). Next: the cause "Schema.optionalWith".
## Rules           the answers above, with date and name
## Counts          | when | commit | errors | files | what had landed |
## Codemods        | name | kind | files | errors before > after | kept or taken back, why |
## Differences     | what differs | where seen | why it is fine | who said so |
## Traps read      | name | places | verdict |                              (phase 7)
## Faults of before | found while moving, not touched |
## Taken from main | commit | files settled by hand |
```

Add rows, and never rewrite old ones. Write the reason with each decision, or it will be made again, differently.

## "Done" as a script

Write `migration/done.json` now. Later, when the job is nearly over, the list tends to get shorter. A line without a command yet is `"run": null`, and the script calls it INCONCLUSIVE, which is not a pass. Lines that most codebases need:

| Line | What it runs |
|---|---|
| types | the type check of every program: product, tests, packages, tools |
| old names | `node migration/tools/inventory.mjs --old --guide ... --v4 node_modules/effect` |
| tests | the whole suite, and a comparison of the names of the tests with version 3's: none missing, none skipped |
| recordings | the tests that compare with version 3's recordings (phase 3) |
| stored data | version 4 reads what version 3 wrote, and version 3 reads what version 4 wrote |
| old clients | yesterday's client against today's server |
| build | the production build, started once |
| live | one real session, the same steps on both versions |

The script speaks only of a commit with nothing uncommitted, and writes its result beside the settings file. Put `*.result.json` into `.gitignore`.

Three rules for these lines:

- **A check counts only after somebody has seen it fail.** Break the thing on purpose once, and write in `seenRed` when and how. A check that reads an empty list of files is green too, and so is one that looks for a word version 4 no longer uses.
- **Do not ask for one whole test run at the very last commit.** Every small mend would send the whole suite back to the start, and there is always one more small mend. Ask instead that each test file has passed since the last change to anything it imports. Keep the table for that from the first day: file, last commit it passed at, how many cases passed. On a small codebase, simply run everything.
- **"No failures" is not "passed".** A file that crashes while loading reports no failure, and neither does one whose cases are all skipped. Compare the number of cases that passed with the run before.

Mark each line with what it holds up: the merge, or the release. Merge as soon as the first kind is met, and let the rest hold the release. Decide now, too, which kind of red test stops a merge and which gets its mend the day after.

## Have the plan tried, and not only read

Give it to somebody who did not write it. Then give it to a second reader whose task is to **run small programs on version 4** and see whether what the plan says is so. Our plan went through many rounds with readers who held it against itself and against our code. The one who ran things found in one pass what they had missed, because it was about version 4 and not about the plan. Bring that reader in second, not last.

## What cost us most here

- **We first planned to keep every old behaviour, and dropped it a week later.** Converters were designed for database values, for answers and for messages. They stood in the plan until we decided to take version 4's way wherever it has one. Keep something of your own only where version 4 has no answer.
- **"Every test green in one run at the last commit" was on our first list of what done means.** In the last night we froze the code and began again several times, mostly for something small, while other people's changes waited. When we looked up what each test file had last passed on, most of them needed no further run at all.
