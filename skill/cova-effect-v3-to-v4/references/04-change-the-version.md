# Phase 4: change the version, and count

**Ends when** one commit holds the new versions and no source code, and `migration/counts/00.txt` holds the output of every type check, ending in its exit code, with the total in the ledger.

## One commit, and only this

- **Every Effect package at one exact version.** In version 4 they share a number and are released together. Pin it without `^`, everywhere in the repository. Many modules (`effect/sql`, `effect/rpc`, `effect/http`, `effect/ai` and others) are marked `@stability unstable`, and those may break in a minor release. Take the version you chose and stay on it until the move is in: a newer one in the middle moves the count for reasons that are not yours.
- **Out go the packages that are now inside `effect`:** `@effect/platform`, `@effect/rpc`, `@effect/sql`, `@effect/cli`, `@effect/cluster`, `@effect/workflow`, `@effect/experimental` and `@effect/ai`. `@effect/printer`, `@effect/typeclass` and `@effect/ai-google` have no successor: what used them has to be written another way. The other packages for one platform, database, provider or framework stay: `@effect/platform-node`, `@effect/sql-pg`, `@effect/ai-*`, `@effect/opentelemetry`, `@effect/vitest`, `@effect/atom-*`. Do not raise everything "to latest" with a tool: the packages that were merged have a latest release of their own, for version 3.
- **Patches, overrides and exceptions** that name an Effect package. Each has its answer from phase 1.
- **Compiler and lint settings** that name one.

Then install, and look that only one Effect is left: `npm ls effect`.

## Count

```bash
npx tsc --noEmit > migration/counts/00.txt; echo "exit=$?" >> migration/counts/00.txt
node migration/tools/count-errors.mjs migration/counts/00.txt
```

With several programs, make one command that runs them all, so that none is forgotten, and append the output of each to the same file with its own `exit=` line. The counter takes a place that two programs report once. Whatever you decide about repeats, tests and packages, decide it now and count the same way to the end, or two counts can't be compared. Three things to check before believing the number:

- **It finished.** A checker that runs out of memory prints no error either. That is why the exit code is in the file. If it does run out, check one program at a time, or give it more (`NODE_OPTIONS=--max-old-space-size=8192` up to TypeScript 6; version 7 is not a Node program).
- **It reads version 4's types.** Put a file with one wrong line beside the code, such as `Effect.catchAll` on version 4, and see it reported. If the types resolve to `any`, everything passes.
- **It reads your files.** Compare with the list from phase 1.

Effect's own editor plugin helps here: `@effect/language-service`, or `@effect/tsgo` for TypeScript 7, has a rule `outdatedApi` that writes the new name into the error for many members of the `Effect` module.

## How to read the first number

It will be large, and it says little about the work. Ours printed 283,540 type errors, in 13,921 files. Of those lines 104,485 were repeats, because two programs shared code. One wrong import, one service class or one shared type gives hundreds of errors in files that are themselves fine. What counts is the number of causes, and what each costs to clear. Do not hide errors to see less: the list is the work.

## Keep a second number

Count the test files that load at all, from the test runner's own output. A test that cannot load tells you nothing, and often a handful of old names in files that everything imports keep thousands of tests from starting. When the type errors have halved, choose the next cause by this number.

## Two things start today

- **Main moves on, in version 3.** From this commit on, each day of main's work has to be brought over. Do the first take-in (phase 8) within two days, as a rehearsal, while it is small.
- **Shared foundations can begin by hand** (phase 6): what everything else imports. They do not wait for the codemods.

## What cost us most here

- **The type check of the tests was left for later.** Tests can use Effect more than the product does, and then print more errors. Count them from the first day, on their own line.
- **A clean count says nothing about a file that no type check reads.** Phase 1 lists them. Put them into a program before this commit, and the count becomes true.
