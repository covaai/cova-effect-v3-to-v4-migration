# Phase 6: the rest, case by case

**Ends when** the type check of every program ends with `exit=0`: product, tests, packages, tools, and the code from phase 1 that no program read.

This phase runs beside phase 5 from the first day. Foundations go first, the long tail comes last.

## Foundations first, by one person

An error in something shared shows up in everything that imports it. Order the work by how many files import a thing: the database client, how errors are made and sent, the runtime and its layers, request-wide values, logging and tracing, the frame that every route or handler is built with. One person or one agent does these, one after another, each reviewed. They set the pattern for the rest, and two patterns for one thing cost more than the wait.

Find the page for each topic in Effect's `migration/` folder before writing anything: `services.md`, `layer-memoization.md`, `runtime.md`, `fiberref.md`, `cause.md`, `error-handling.md`, `forking.md`, `scope.md`, `schema.md`, `yieldable.md`, `generators.md`, `equality.md`, `fiber-keep-alive.md`.

A helper that takes a schema as an argument needs another type: `Schema.Schema<A, I>` is `Schema.Codec<A, I>` now. `Schema.Schema<A>` still exists, and says nothing about the encoded side.

One foundation deserves a warning. A `FiberRef` that is set in the middle of a request has no straight replacement. A `Context.Reference` computes its default once for the whole process, so a mutable cell made in that default is shared by all requests. Make the cell when the request begins, and provide it there. Prove it with a test that runs two requests at the same time.

## Then the tail, in parts that share no file

```bash
node migration/tools/count-errors.mjs migration/counts/31.txt --split 8
```

This cuts the files, not the errors, and keeps neighbours together. We had 1,605 type errors left in 407 files, in 16 parts, and all could be worked on at once. Without such a cut, two people mend the same file in two ways.

What each part's brief holds:

- its files and their error lines, and the rule that nothing outside the list is changed. A change that is needed elsewhere is reported, not made
- where to look a name up: the map, then the topic page, then the declaration in the installed package. A name that is not in the package does not exist, even when it sounds right
- the rules from phase 2, among them what nobody may do to get a green line
- the guide's list of traps ([section 11](../../../guide/README.md#11-look-it-up-by-what-you-see))
- what to give back: the files changed, the places in doubt, any fix made twice (that becomes a codemod), any fault that version 3 has too

## How several work at once

- **A working copy for each,** and a patch as the only way in. One person applies the patches, commits, and runs the type check on everybody's work together, once a round. Counts of half-finished trees cannot be compared.
- **The list of work is a file,** and not messages. It says who has what. Read it before taking the next piece, and enter a finished piece there. An agent reads a message only when its present piece ends, so to change what somebody is doing now, stop them and give them the whole new brief.
- **Few at a time.** The machine sets the pace. When it is busy, more helpers only wait for each other. One heavy job at a time, short ones first. A second machine for type checks and tests is worth more than ten more helpers.
- **Expect to be stopped in the middle,** by a usage limit, a crash or a holiday. Small commits and a line in the file for every open piece let a stranger go on.

## The review

Somebody who did not write the change reads it, beside the version 3 text. The question is not whether it is good code. It is: **does it still do the same, and if not, is the difference on the list?** They have the list of traps open, and look first at what the type checker cannot see: values cast to a type, `catch` around things that can die, times and zones, retries, what happens when it is cancelled, `null` against absent.

The reviewer does not repair, and the author does not approve. A remark is a claim, so check it before changing the code. The same goes for a ruling by whoever leads: tell everybody that it may be wrong, and that running the thing settles it.

What to look for in a review: the same fault in the neighbouring file, a test that also passes on the broken code, a codemod that skipped a place without saying so, the old form in tests and scripts, and a claim that nobody had run. So a mend comes with a test that was seen to fail first, and the reviewer checks that it was. Two readers who do not know of each other are worth it for codemods that touch everything, and for whatever guards or hides data.

## When the count is zero

Zero is where a different kind of error begins to be found. Before going on:

- **Run `inventory.mjs --old`.** It also reads the files that no program reads. A line with OLD is a name that is gone. A line with READ is a place for a person: `answer.right` in a file whose types are lost, or a comparison with `"TimeoutException"`, which compiles and never matches again.
- **Errors hide errors.** While a call was an error, everything read from its answer was unchecked. So the last count can be zero with such a place still in it.
- **Run each script that no program reads,** once, on made-up input.
- **Look for types that became `any`.** `InstanceType<typeof UserService>` gave the service on version 3. On version 4 it is `any`, without a type error, and a method that does not exist passes too ([43](../../../examples/v4/43-type-of-a-service.ts)). Write `UserService["Service"]`. `inventory.mjs --old` lists these places, and where there are many, a codemod can change those whose class is a service. To test any other type, give it to something it cannot fit: `const wrong: "x" = users.find("1")`. No error means `any`.
- **Look at casts** near anything that comes from outside: rows of the database, parsed JSON, answers of others. A cast compiled on version 3 and compiles now, and the value underneath may have another type.
- **Late renames** (such as `Default` to `layer`) and other changes of style come now, as codemods, each counted.

## What cost us most here

- **Several builders shared one working copy.** Each kept to their own files, and it still went wrong: a test read a file that somebody else had broken on purpose for a minute, and unfinished copies from before a codemod would have undone it with the next commit, without a conflict. Hence a copy for each, and patches.
- **We began to improve older code on the way.** Each review asked for more, and in the end we took the improvement out and gave it a change of its own. Mend an old fault only where the move has to touch the line anyway.
