# Phase 8: take in main, every day or two

**Begins** the day the version changes, and goes on beside phases 5 to 7. **Each round ends when** main's new commits are in, the type check is back to where it was, and the tests of what came in have run.

Have this ready before the version changes, rehearse it once on a copy, and then do it however busy the day is. The distance between two rounds decides how much work a round is.

## Why not a plain merge

Main is written in version 3, your branch in version 4. In a plain merge almost every changed line conflicts, and that is the lesser harm. Where main added a function in a place that nobody else touched, git merges it without a conflict, and the branch now holds version 3 code that nobody was asked to look at. Some of it even type-checks: `Schema.Date` in a new line means the old thing, in a file whose other lines mean the new one.

## The way that works

Let the codemods translate main first, and merge afterwards. Both the old state of main and the new one are put through the same codemods. What differs between the results is what your colleagues changed, now in version 4's words:

```bash
change=$(sh migration/tools/in-v4-form.sh <last commit of main you hold> main "node $PWD/migration/rules/apply.mjs --from-3")
git cherry-pick $change         # conflicts only where a person changed the same lines
git merge -s ours main          # says that these commits are in; it changes no file
```

This needs codemods and hand work in separate commits, and rules that run without a type checker (phase 5). The once-only rules are safe here, because both sides start from version 3 text: that is what `--from-3` says. A codemod written since the last round is no trouble either: it runs over both sides, so it cancels out.

Then, in this order, and **before the merge is committed for others to use**:

1. **Settle conflicts in version 4's words.** No codemod will read these lines again. Look out for the SWAPPED names.
2. **Versions and lock file.** If main changed a dependency, keep version 4's lines and main's change, and make the lock file again with an install. Do not merge a lock file.
3. **Type check.** What only the third and fourth kind of rule can see shows up now.
4. **Read what git merged without asking**, at least where both sides had changed the file. What goes wrong after such a round sits in lines that did not conflict, because nobody was asked to read them.
5. **The checks that read source code,** each with its planted mistake (phase 3). A merge can make them blind.
6. **Main's tests and the recordings.** Run them, and also the tests that exist only on your side. A new endpoint has no recording yet, and where main changed on purpose what the code does, the old recording is out of date. Both are made in the version 3 checkout, at main's commit, and never from your branch. Best is that whoever changes main records there with the change.
7. **A line in the ledger:** main's commit, files settled by hand.

**When both sides have mended the same fault,** choose one of the two for the whole group of files, and take the other out everywhere, with its helpers and tests. Settled line by line, you get half of each.

## Making it easy for main

Tell the others what is coming. Ask for no wide renames or moves in these weeks. For a new file, version 3 code that is easy to translate beats clever code. If the last days are busy, agree on some hours without merges for the final round, and keep to them.

## What cost us most here

- **We waited eight days before the first round,** because the tool for it was not ready. 590 files had to be settled by hand. The last round, after a few hours, had nothing to settle.
- **We watched the conflicts.** Git merges a file without a word when only one side touched the lines, and version 3 code can come in that way. Codemods and a search for old names do not see all of it, and the type checker sees more. We came to type-check the merged tree before anything else, and should have done so from the first round.
