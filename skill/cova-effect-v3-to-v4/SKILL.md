---
name: cova-effect-v3-to-v4
description: This skill should be used when moving a TypeScript codebase from Effect 3 to Effect 4 ("migrate to Effect 4", "upgrade effect to v4", "how big would the move be"), when planning such a move, when writing codemods for it, when bringing version 3 code or an open branch into a codebase that has moved, or when something behaves differently after the upgrade. Not for writing new Effect 4 code, and not for other upgrades.
---

# Move a codebase from Effect 3 to Effect 4

The move has two halves. The type checker leads through the first: names, imports and shapes that are gone. It says nothing about the second: functions that kept their name and do something else, stored data, clients that are still on the old version, alerts that look for an old name. So write down what version 3 does before touching it, make the big changes with codemods, and compare at the end.

It comes from moving a codebase of 13.5 million lines of code in December 2026. Most pages end with what cost us most there and what to do instead.

Written for Effect 3.22 to 4.2.2. Where the installed version says something else, the installed version is right.

## Up to about 50 files: the short road

One person or agent, one branch, and only the sections named here. Pass by the rest of this skill, and everything about splitting work.

| | Do | Read |
|---|---|---|
| 1 | Bring version 3 up to date. List the names that the code uses, and compare them. Look for packages that stand in the way. No experiments | [01](references/01-take-stock.md), sections 1, 2, 3 and 5 |
| 2 | Record what version 3 does, and see each recording fail once | [03](references/03-record-on-version-3.md), "What to record". The database only if there is one |
| 3 | Change the version in one commit, and count the errors | [04](references/04-change-the-version.md), the first two sections |
| 4 | Run the codemods that come with this skill. Write one more only for a SWAPPED name, or for what you have mended by hand twice | [05](references/05-codemod-loop.md), down to "Four kinds of rule" |
| 5 | Mend the rest by hand | [06](references/06-case-by-case.md), "Foundations first" and "When the count is zero" |
| 6 | Run the recordings and the tests. Look up each name you use in the guide's [list of traps](../../guide/README.md#11-look-it-up-by-what-you-see) | [07](references/07-prove-it-behaves.md), steps 1 to 4 |
| 7 | Release | [09](references/09-release-and-back.md), "What to watch" and "The way back" |

Take version 4's behaviour where it differs, and write each difference down with its reason. "Done" is three lines in `migration/done.json`: the types, the old names, and the tests with the recordings. Merge the other open branches first and agree on a quiet day, and phases 8 and 10 fall away. Values of version 3 and 4 do not mix, so a library that hands Effect values to others needs a new major version.

We tried it on a made-up shop of ten files. After the codemods and one round by hand there was no type error left, and the shop's own tests were all green. The recordings still showed three faults. One order with an old kind of id made the whole list unreadable, a blank quantity was read as 0, and the opening hours were an hour out on the two days when the clocks change.

## Where to look things up

Use these in this order. Never write a version 4 name from memory: many names from the test versions were changed again before the release, and they look right.

1. **Effect's own notes**, in `https://github.com/Effect-TS/effect` at the tag of the version to be installed (`effect@4.2.2`): `MIGRATION.md`, one page a topic in `migration/`, and `migration/v3-to-v4.md`, one line for each changed name. That last file has 17,000 lines: search it. The npm package does not contain these files.
2. **The installed package:** `node_modules/effect/AGENTS.md`, `ai-docs/`, and the declarations and source. This settles every doubt.
3. **[The guide](../../guide/README.md)** in this repository (`https://github.com/covaai/cova-effect-v3-to-v4-migration`), for what the type checker does not catch. Section 11 is sorted by what one sees going wrong. Nearly every entry has a file in [`examples/`](../../examples/) that was run on both versions. If only this folder was copied into a project, clone the repository as well.

Effect's makers offer a skill too, `effect-v3-to-v4` in `https://github.com/Effect-TS/skills`: it is good at changing code file by file, and this one adds the planning, the codemods, the proof that it still does the same, the merges and the release. Use both. Theirs helps most in phase 6.

## Start, or go on

Look for `migration/ledger.md` in the project. If it is there, read it and go on from its "Now" line. If not, begin with phase 1. Write each count, decision and difference into the ledger when it happens, so that anybody can go on from the file alone.

Everything the move needs, and nobody needs afterwards, lives in `migration/`: `ledger.md`, `inventory.tsv`, `counts/`, `rules/`, `tools/` and `done.json`. Begin with three copies:

- `scripts/` to `migration/tools/`, and `assets/rules/` to `migration/rules/`. The pages below name them so
- `scripts/recording.mjs` and `recording.d.mts` to where the recordings will stand, beside the tests, such as `test/recordings/`. They stay when `migration/` goes

## The ten phases

Read the page of a phase when it begins, and not before. Do not start the next one until the end can be seen.

| | Phase | It ends when |
|---|---|---|
| 1 | [Take stock, and try the move on a copy](references/01-take-stock.md): seven experiments in a throwaway branch | each has its answer in the ledger, as a number |
| 2 | [Decide the rules, and what "done" means](references/02-rules-and-done.md) | the questions are answered, and "done" is a script |
| 3 | [On version 3, record and prepare](references/03-record-on-version-3.md) | the recordings pass twice and have each been seen to fail |
| 4 | [Change the version, and count](references/04-change-the-version.md) | one commit has the new versions, and the first count is saved |
| 5 | [The codemod loop](references/05-codemod-loop.md) | no cause is left that a codemod clears more cheaply than a person |
| 6 | [The rest, case by case](references/06-case-by-case.md) | every type check ends with 0 errors and `exit=0` |
| 7 | [Prove that it still does the same](references/07-prove-it-behaves.md) | every line of `done.mjs` is VERIFIED |
| 8 | [Take in main, every day or two](references/08-take-in-main.md), from phase 4 on | each round leaves the count where it was |
| 9 | [The release, and the way back](references/09-release-and-back.md) | the way back has been closed on purpose |
| 10 | [The branches that are still open](references/10-open-branches.md) | each is merged, moved or closed |

5, 6 and 8 run side by side. Phase 3 needs a version 3 that works: do it before phase 4, and keep that version installed until the release is behind you.

## How much of it a codebase needs

Size decides how much machinery to use, and never the order.

| | About 50 files | About 1,000 | 10,000 and more |
|---|---|---|---|
| Experiments (1) | only the names | all seven | all seven, before any plan is believed |
| Recordings (3) | the endpoints, and one of each stored record | the same, and every schema that is stored or sent | the same, made by a script that walks all of them |
| Codemods (5) | the ones in `assets/rules/`, and your SWAPPED names | also those with 15 places or more | most of the changes, and they must be repeatable |
| Who works (6) | one | a few, with a reviewer | many, no file in two hands, one person counting |
| Taking in main (8) | agree on a quiet day | every day or two, by the script | the same, rehearsed before phase 4 |
| Open branches (10) | merge them first | first, where possible | needs the codemods kept at a tag |

Never skip, at any size: the recordings, the traps (step 3 of phase 7), old stored data, and the count of errors being a finished run.

## What holds all the way through

- **Do the same as before.** Take version 4's behaviour where it differs, and write the difference down with its reason. Better code comes later, in a change of its own.
- **Nothing that only quiets the type checker:** no cast to `any`, no ignored error, no stub, no file that gives the old names back, no test skipped or its expected value changed without a line on the list of differences. An error that was silenced becomes a failure at run time.
- **Codemods and hand work in separate commits.** Taking in main and moving open branches both depend on it.
- **Count after every step, and compare the causes, not the total.** One wrong import can print a hundred errors, and one error can hide ten.
- **Whoever wrote a change does not review it.** The reviewer asks one thing: does it still do the same?
- **A check that has never failed proves nothing.** Break the thing once on purpose, and watch.

## Splitting the work between agents or people

Give one of them the ledger, the type check and the commits. The others get a list of files that nobody else has, and give back a diff with the places they doubt. Phase 6 says what a brief contains. Stay with one until the foundations are done: two patterns for the same thing cost more than the wait.

## The scripts

Plain Node (22 or later) and `sh`. On TypeScript 7, first: `npm install -D @typescript/typescript6`. The scripts that read code need a TypeScript with a JavaScript API, and version 7 has none. Each script explains itself in its first lines.

| Script | For |
|---|---|
| `scripts/inventory.mjs` | which members of Effect are used, how often, and what became of each. `--old` finds version 3 names that are left, and lists places for a person to read |
| `scripts/compare-names.mjs` | reads the declarations of both versions, and says where the arguments, the result or the kind changed with the name |
| `scripts/count-errors.mjs` | groups a type checker's output by cause, compares two runs, cuts the rest into parts that share no file |
| `scripts/recording.mjs` | writes down answers on version 3 and compares version 4's with them. For tests to import |
| `scripts/done.mjs` | runs the checks that "done" was defined as |
| `scripts/in-v4-form.sh` | puts main, or an open branch, through the codemods so that it can be merged |
| `scripts/check.mjs` | tests the scripts above on a made-up project |
| `assets/rules/apply.mjs` | runs the codemods over the folder it is started in |
| `assets/rules/rules.mjs` | the codemods nearly everybody needs: imports, services, `Either` to `Result`, `Schema.Union` and its like, and two tables of names to add yours to |
| `assets/rules/check.mjs` | tests each codemod on a text before and after, and runs it twice |
