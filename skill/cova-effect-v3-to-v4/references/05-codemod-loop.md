# Phase 5: the codemod loop

**Ends when** no cause is left that a codemod would clear more cheaply than a person, every codemod changes nothing on a second run over everything, and the ledger has a line for each.

A codemod is a script that rewrites code. It makes the same change everywhere, so its mistakes are all alike and can be put right together. And it can be run again, over what your colleagues wrote last week. Phases 8 and 10 depend on that, so it is worth writing one even where a person would be about as fast.

Start from the ones in this skill's [`assets/rules/`](../assets/rules/rules.mjs), copied to `migration/rules/`. They cover the imports, `Context.Tag`, `Either`, and the schemas that take a list now, and they have two tables for names. Run them one at a time, each with a commit of its own, and `check.mjs` after every change to a rule:

```bash
node migration/rules/check.mjs
node migration/rules/apply.mjs --rule imports      # then services, either, schemas, names, and swapped once
```

Add names from `names.tsv` to the tables, and further rules beside the others. Phases 8 and 10 run all of them in checkouts where nothing is installed. So `apply.mjs` changes the files of the folder it is started in, leaves `migration/` alone, and needs only its own parser.

## The loop

1. **Choose** the biggest cause in the last count that has one right answer. The order that works: imports first, since a missing module hides everything behind it; then the shapes everything hangs on (services, layers, errors); then renamed functions; then schemas; then whatever the count says. A fix made by hand for the second time is a codemod too. So is one with few places that a colleague on main may write again tomorrow: what you mended by hand comes back with the next merge, and what a codemod mends is gone again in a minute.
2. **Write** it from the map and from the installed package. Look the new name up in `v3-to-v4.md`, then read its declaration in `node_modules/effect`. Many "renames" also changed their arguments or what they return, and the declaration is where that shows. `names.tsv` from phase 1 lists them.
3. **Prove** it on a before-and-after pair of files made from real places: two or three that must change, and the ones that must not (the same word in a comment, in a string, on an object of your own, under a local name that hides the import, and code that is on version 4 already). Then run it on its own output. The second run must change nothing.
4. **Try** it on five to ten real files, and read every line of the diff.
5. **Run** it over everything. Somebody who did not write it reads twenty changed places, ordinary ones and odd ones, and also what the codemod left alone. For one that touches everything, ask two people who do not speak to each other first.
6. **Count**, and compare:
   ```bash
   node migration/tools/count-errors.mjs migration/counts/06.txt migration/counts/07.txt
   ```
7. **Keep it only if it helped.** The total can hide this, so compare the causes. The cause should fall by about as many places as were changed. Then read the causes marked NEW, first the ones in files it touched. An error that was hidden behind the old one is fine. An error the codemod made means: take the run back (`git checkout -- .`), put that place into the "before" file, and go to 3. A cause that rises by more than the other fell means the same. Taking it back loses nothing else: `apply.mjs` refuses to run while anything is uncommitted, and nobody edits this copy by hand until the run is committed or taken back. Run a tool of your own on a clean tree too.
8. **Commit it alone**, with the name of the rule and the number of files. Never together with a change by hand. Later, "what the codemods do to main" and "what people did" have to be told apart.

Count after every one or two codemods. Five codemods later nobody knows which of them brought in the new errors.

## When the count stops falling

Sort the errors by cause, take the twenty most common, and write beside each: codemod exists, codemod to write, or by hand, and **who**. An empty name in that list is why the number stands still.

## Four kinds of rule

| Kind | When | What to watch |
|---|---|---|
| **Repeatable** | The old form is wrong on version 4: `Effect.catchAll` | A second run finds nothing, by itself |
| **Once only**, as `swapped` is | The old form is right on version 4 too, and means something else: the rows marked SWAPPED. `Schema.Date` becomes `Schema.DateFromString`, and `Schema.DateFromSelf` becomes `Schema.Date`. The same goes for `BigInt`, `URL`, `Duration`, `Option` and the collections, and for `SqlSchema.findOne` | A second run would change its own output. Do both halves in one pass over version 3 text, write down which files are done, and never run it over a file somebody has written in version 4's words |
| **From the error list** | The right change depends on a type: is this `.left` an old `Either`? | Read the position from the type checker's output, and change it only if the text at that place is what you expect. It cannot run on main's code in phases 8 and 10, so those places are fixed after the merge |
| **List only** | It takes judgement | It prints file and line, and changes nothing. The same goes for the doubtful places of every other rule. No `TODO` in the code: nobody finds them again |

## How to write one that does not surprise

- **Parse the file, and follow its imports.** `S.Struct`, `Schema.Struct` and `import { Struct } from "effect/Schema"` are the same thing, and a local variable called `Effect` is not. Text search gets both wrong.
- **Change the words that change, and leave the rest of the file as it is.** A tool that prints the whole file again fills the diff with line breaks, and every open branch will conflict with it.
- **No type checking inside.** It makes each run many times slower. What needs a type is of the third kind.
- **Rules can meet in one place.** Apply one, read the file again, apply the next. Two edits on the same words in one pass are an error in the rule.
- **The changed file must parse.** If it does not, leave the file as it was and list it.

## Text that no type checker reads

Names of Effect modules and functions also stand in strings and comments: `vi.mock("@effect/platform")`, bundler settings, lint rules, tests that search the source for a word. The last kind is the most dangerous, because it still passes: a test that forbids `Effect.catchAll` in some folder finds none on version 4 and passes for ever. The inventory lists strings that name an Effect package. Search for the function names yourself, and check each such test by planting what it should find. Try your own search in the same way, on something it must find, before you believe "none left". `git grep -E` on a Mac, for example, does not know `\b` and reports no match. `git grep -P` does.

## What every codemod has to show

1. What it writes parses.
2. A second run changes nothing.
3. A dry run and a real run make the same edits.
4. The list of doubtful places is the same each time.

When ours first ran over everything, most of what went wrong was not the edit. It was running twice, running side by side, or what the codemod reported about itself.

## What cost us most here

- **A codemod that was taken back had no owner.** Taking it back was right. Its places then stood on nobody's list, and came back near the end.
- **We waited for errors that never came.** An old `.left` on a value whose type was already lost gives no error. Search for such reads with `inventory.mjs --old`, and don't wait for the type checker.
- **One working day of hand work hardly moved the count.** Then somebody sorted the errors by cause. About a dozen codemods explained most of them, and several had nobody to write them. In the evening of the same day the count had fallen by more than a third.
