# Phase 1: take stock, and try the move on a copy

**Ends when** `migration/inventory.tsv` and `migration/names.tsv` exist, and `migration/ledger.md` holds the answers to the seven experiments below, each with the command that gave it. Up to about 50 files, the two lists are enough: leave out sections 4 and 6, and take the count in phase 4.

A guess at the size of this move is nearly always too low. The reference lists which names went, and says nothing of how one missing name breaks a thousand lines that never mention it. So write the plan on one page, and then try it on a copy before anybody trusts it. What is kept is the notes, the codemods and the lists. Our own trial took a day. It confirmed most of the plan, and it added one step: a script compares old and new before a name is changed.

## 1. Bring version 3 up to date

On the main branch, before anything else:

- Bring every Effect package to its newest 3.x or 0.x release. The rename map is written against that one.
- The type check says 0 errors, for every program. One error left on version 3 stays in every count that follows, and looks like part of the move.
- The tests are green. Write down those that are red already. They are not part of this job, and in two weeks nobody will remember which they were.
- Bring forward what version 4 asks of other packages, as far as version 3 can live with it. At 4.2.2: `@effect/vitest` wants vitest 5, `@effect/opentelemetry` wants version 3 of the OpenTelemetry packages, `@effect/atom-react` wants React 19, and the Node packages want Node 22.19 or later. Read `peerDependencies` of the release you will install. Each of these is easier alone than inside the big change.

## 2. Get the sources

Clone `https://github.com/Effect-TS/effect` twice, outside the project or in a folder git ignores: once at the tag of the version you will install (`effect@4.2.2`), once at the branch `v3`. The first holds `MIGRATION.md`, `migration/*.md` (one page a topic) and `migration/v3-to-v4.md` (one line a name, 17,000 lines: search it, never read it whole). The npm package does not hold that folder.

Two warnings. `effect-smol` was the repository of the test versions, and pages written then teach names that were changed again before the release (`ServiceMap`, `effect/unstable/...`): leave them alone. And the map is generated from one commit, so it can be behind the package you install. Where the two disagree, the package is right.

## 3. List what the code uses

```bash
npm install --prefix ../effect-4 --ignore-scripts effect@4.2.2     # and the other Effect packages you keep
node migration/tools/inventory.mjs --guide <effect 4>/migration/v3-to-v4.md --v4 ../effect-4/node_modules --out migration/inventory.tsv
```

The first line puts version 4 beside the project, for `--v4` to read. The status column says how each name will behave:

| Status | What it means for the work |
|---|---|
| new name or shape | The type checker will report it. Most of the codemods come from these rows |
| **SWAPPED** | The old name still exists and means something else. `Schema.Date` read text on version 3 and holds a `Date` on version 4. It often type-checks either way. These get a codemod of their own kind (phase 5) |
| same name, read the note | The arguments or the behaviour changed. The note says how |
| same name, took over another | Version 4 also uses this name for another old one. Mostly harmless: `Effect.map` also stands in for `Effect.negate`. Look for the exception. `SqlSchema.single` is called `findOne` now and fails without a row, and the old `findOne`, which gave an `Option`, is `findOneOption`. The map has no line for that |
| same name | **Not a promise that it does the same.** The map lists changed declarations. `DateTime.add` and `Random.nextIntBetween` have no line in it, and both behave differently. Phase 7 goes through these rows |
| removed, no guidance, GONE | Needs a decision by a person. Few, and each takes time |

The script reads what is taken from an import. Methods on values (`schema.annotations(...)`, `Service.Default`, `result.left`) show up only when the type checker runs on version 4.

Is a new name only a new name? This reads the declarations of both versions, and runs neither:

```bash
node migration/tools/compare-names.mjs migration/inventory.tsv --v3 node_modules --v4 ../effect-4/node_modules --out migration/names.tsv
```

For example, `Schema.between(0, 50)` became `Schema.isBetween`, which takes `{ minimum, maximum }`. The map says "rename", and a codemod that only swaps the word writes something wrong. Every row that says `other arguments`, `other result` or `other kind` gets its own codemod rule or a person. `one more, optional` means that your calls still fit, and mostly there is nothing to do. Read what happens without the new argument: `Random.nextIntBetween` has a new option, and that is the hint that its range has changed.

## 4. Find the code that nobody checks

```bash
: > migration/read.txt                                     # empty it first
npx tsc --noEmit --listFilesOnly >> migration/read.txt     # once for each program you have, into one file
node migration/tools/inventory.mjs --read-by migration/read.txt
```

Scripts, one-off tools, test folders and plain JavaScript often belong to no program. When they break, nothing reports it. Either put them into a program now, or write them down for phase 6.

## 5. Look for what stands in the way

- **Packages of other people that are built on Effect 3** (`npm ls effect`). A value made by version 3 is not a valid Effect for version 4, in either direction. Each such package needs a release for version 4, or a replacement, before phase 4.
- **Patches** of Effect packages in your repository. Each one ends as: solved in version 4, an option of version 4, or a change at the place that needed it.
- **Boundaries.** Who else reads or writes what this code encodes: browsers with an old page open, phone apps, other services, queues, stored rows, caches. Phase 2 has to say what may change for each.

## 6. Seven experiments

Each one answers a question that a plan would otherwise guess at. Cut the trial branch from main **as it was two days ago**, so that there is something to merge in experiment 5. Write the answers into the ledger. The right-hand column is what we measured, in a codebase of 13.5 million lines.

| | Question | What to do | What it decides | Ours |
|---|---|---|---|---|
| 1 | How big is it really? | Change the version, install, type-check, **before any codemod**. Product, tests and packages each on their own | how much time to plan, and for whom | 283,540 type errors printed. We took this count last, eight days after the others |
| 2 | Is a new name only a new name? | `names.tsv` from section 3 | which names a codemod may simply swap | of 279 new names, 86 must also be used in another way |
| 3 | What does one slice need? | Port one service with its schema, its store, its route and its test by hand, until its own files are clean | what the codemods have to write, and what they can't | planned first, done late. It should have come before the codemods |
| 4 | Do codemods work on everything? | Write a few for the biggest causes, run them over all the code, and then again | codemods first or not, and what is wrong with yours | 18,778 files in under four minutes, and nothing more when run again |
| 5 | Can main go on meanwhile? | Merge two days of main twice: plainly, and with the codemods run over it first | whether the team has to stop, and how often to take main in | 276 files to settle, against 5 |
| 6 | Is one more codemod worth it? | Count before and after each, cause by cause | which to keep | one removed 239 errors and caused 390 of a new kind. It was taken back |
| 7 | What changes without an error? | The same few lines on both versions: a stored record, a row, a refused request, a page that is still on version 3 | the first lines of the list of differences (phase 2), and what to record (phase 3) | dates, failed answers and empty answers all changed |

**1, the bare count.** The commands are in phase 4. Keep the output: when the version changes for good, that count should come out near this one. If it does not, find out why before going on.

**4, everything twice.** Ten files show whether a codemod can work. All of them show whether it does. Write down the hash of the tree after each run. Only on the trial branch, since this commits everything:

```bash
# run both lines twice: the same hash both times
node migration/rules/apply.mjs && git add -A && git commit --allow-empty -qm "trial: all rules"
git rev-parse "HEAD^{tree}"
```

Unless it is told otherwise, `apply.mjs` leaves out the rules that may run only once (phase 5). What came to light in ours, and only at full size: a rule that wrote a package's name where a variable's belongs, a list of doubtful places that was longer the second time, a file read while another process was writing it, files skipped because they do not contain the word "effect", and codemods that rewrote their own tests.

**5, the merge both ways.** Neither command touches a branch (git 2.40 or later):

```bash
git merge-tree --write-tree --name-only trial main                                   # plainly
change=$(sh migration/tools/in-v4-form.sh <main two days ago> main "node $PWD/migration/rules/apply.mjs --from-3")
git merge-tree --write-tree --name-only --merge-base=$change^ trial $change          # codemods first
```

Count the files in conflict. Then look at what merged **without** one: after a plain merge, a file that somebody added two days ago is in the branch as it was, in version 3. The trial says which way is better, and not how many conflicts to expect. They come from lines changed by hand, and there are hardly any of those yet. Our 5 files came from two days of changes. The first real round brought eight days of them, and 590 files.

**7, in pairs.** Load version 3 from the project and version 4 from the copy, give both the same input, write both answers as JSON with sorted keys, and compare. Decide nothing yet about keeping the old answers. Phase 2 does that.

## What cost us most here

- **We counted late and compared with the wrong number.** The count from the trial had 15 codemods in it, and until the version changed it stood in for the size of the job. Take the bare count first.
- **We counted uses and took it for time.** Most of the uses that had to change could be changed by a codemod. The count does not say how long the others take. Plan people's time by the causes that need a person, and expect more of them than the first count shows.
