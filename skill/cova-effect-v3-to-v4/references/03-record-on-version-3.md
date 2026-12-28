# Phase 3: on version 3, record and prepare

**Ends when** the recordings are in the repository and pass twice in a row on version 3, each of them has been seen to fail, and the preparing changes are on the main branch with a clean type check.

When there are no type errors, the pieces fit together. That does not say whether they still do the same thing. The tests move with the code, some of them through the same codemods, so they can be wrong in the same way. Only what version 3 really did, written down before anybody changed the code, is independent of the move. All of this needs a version 3 that works, so do it while everything still is one.

## What to record

Record at the outer edge, where the code meets somebody else. What lies inside is going to be rewritten:

| Edge | One recording for each |
|---|---|
| Answers of your server | shape of endpoint: found, list, created, deleted, refused, not found, unreadable request, each declared error, an unexpected error |
| RPC | the exact frames: request, success, stream chunk, each kind of failure |
| Schemas | encode and decode of every schema that is stored or sent: usual, empty, absent, null, very large, odd characters, dates with fractions |
| Requests you send to others | the body and headers as they leave, with sign-in headers masked. Replace `globalThis.fetch` with a function that keeps them. Each request carries a random `traceparent` and `b3`: mask both |
| Times | what your date calculations give on the two nights when the clocks change, and how often a schedule runs |
| Values from the database | one row with every column type you read, with its JavaScript type (the query is below) |
| Two requests with a field too many | a raw request with an unknown field, and an answer with one. Is each refused or read? The setting that decides this can lose its effect |
| Ids | how many stored ids a strict UUID check would refuse. Look at ids that no UUID generator made: they can have the right form and still fail the check |
| What people and machines read in logs | names of errors that alerts and dashboards look for, names of spans and metrics, and what one failing request with a marked secret in its header, address and body leaves in the log |
| Speed | two or three paths that must not get slower. Measured afterwards, there is nothing to compare with |

`recording.mjs` writes and compares such a file. Keep it beside the recordings and the recordings beside your tests, not in `migration/`, which goes away:

```ts
import { openRecording } from "./recordings/recording.mjs"

const answers = openRecording("test/recordings/orders.json")
answers.add("an order that is not there", await getOrder("9"))
answers.close()
```

With `RECORD=1` it writes the file, once. Without it, it compares, and throws when something differs that `differences.json` does not explain.

Rules that keep a recording honest:

- **The inputs are stored, beside the answers.** Do not make them up at each run: a generator with a fixed seed gives other values on version 4 than on version 3.
- **No secret and no real person's data in a recording.** It goes into git. Mask sign-in headers, cookies, keys and tokens before the file is written: `recording.mjs` masks the usual sign-in headers, and the names you give it with `{ mask: ["x-shop-key", "traceparent", "b3"] }`. It does not look inside text, such as an address. Build samples of stored data from made-up records, or keep them out of git.
- **The clock and the ids are fixed** while recording. Use your test runner's fake timers, and not Effect's `TestClock`: it changed as well. Record twice, and compare: what differs between two runs of version 3 would be blamed on version 4 later.
- **Odd values belong in it:** blank text, a number with letters behind it, the form of the oldest record you still have, an id somebody once typed by hand. The usual ones nearly always survive.
- **The recorder does not use Effect.** Neither does whatever compares.
- **Nothing writes a recording again to make a run pass.** Switch off your test runner's automatic snapshots. A recording stays as version 3 made it, and what may differ goes into `differences.json` with the reason.
- **Compare as data, not as text.** Version 4 may write the same keys in another order. Where bytes do count (a signature, a hash, a cache key), record the bytes in a recording of their own.
- **Break it once.** Change a field name, see the recording fail, change it back.

## Ask the database what it gives back

Do this on the first day. Run one query through your own client on both versions, and print the type of every value. This one is for Postgres. Add the types you use:

```sql
select now()                            as moment,
       '-infinity'::timestamptz         as moment_at_the_edge,
       date '2026-12-20'                as day,
       time '09:00'                     as time_of_day,
       1::int8                          as big,
       count(*)                         as counted,
       sum(1)                           as summed,
       0.95::real                       as single,
       0.1::numeric                     as exact,
       jsonb_build_object('at', now())  as inside_json,
       array[1.5, 2]::numeric[]         as list
```

If one column makes the whole row fail, write that down, take it out and go on. Version 4 has no reader for some types, such as `tsvector`, and such a column has to be cast to text in the query ([42](../../../examples/v4/42-column-without-reader.ts)). Then go the other way: send a date, an object, a list and a computed fraction as parameters, and read back what was stored. Also compare a number with a text column, since version 4 sends it as a number. Settle the rule for each type before a codemod touches a row. A date inside JSON that the database builds is still text, so one rule for all dates is wrong.

## Make the tests fit for the move

While everything still runs on version 3:

- **Cut the tests off from the network,** in the runner's set-up file, and run them without real keys. Version 4 puts a program together in another order, so a stand-in that replaced a service everywhere can be passed by, and the test then reaches the real one. With the network off, that shows as a red test.
- **Give a planted mistake to every check that reads source code.** Lint rules and tests that search for a name of version 3 find nothing on version 4, and pass. List them, give each a small piece of bad code that it must refuse, and run them after every rename and every merge.
- **Build stand-ins with the library's own constructors,** not as object literals with a cast. Otherwise the stand-in keeps the old form, the code that reads it does too, and the test stays green while both are wrong. Search the tests for literals with `_tag` and for `as unknown as`.

## What else to put aside

- **The names of all tests**, with passed, failed or skipped, by file. Most runners can print JSON. Phase 7 compares it.
- **Samples of stored data**, made up or kept out of git, or a read-only script that reads some rows of every kind on both versions and compares a hash of what came out.
- **A client built from version 3**, to run against the new server.
- **A checkout of the last version 3 commit, installed and working**, beside the project. A recording that turns out to be missing can still be made there after the version has changed, so nobody has to wait for the last one. For weeks the question will be "what did it do before?", and running it answers that sooner than reading.

## Changes that are safe before the move

Whatever version 3 can already say in version 4's words, change now, on main, one codemod at a time. The type checker works, the tests work, and the result is released in small pieces. Record first, and change after: the recordings are the proof for these changes too. Every place changed here is one less in the big change, and it is also the first run of your codemod tools.

Usual ones: `Effect.zipRight(b)` to `Effect.andThen(b)`; `Effect.zipLeft(b)` to `Effect.tap(b)` when `b` is an Effect; `Effect.dieMessage(text)` to `Effect.die(new Error(text))` after checking who reads the message; `Effect.catchSome` to `Effect.catchIf` in its plain form; `Effect.retry(waits.pipe(Schedule.compose(Schedule.recurs(2))))` to `Effect.retry({ schedule: waits, times: 2 })` ([45](../../../examples/v4/45-limit-retries.ts)); `Effect.functionWithSpan` to `Effect.fn`; a `FiberRef` that only holds a default and is set with `Effect.locally`, to a `Context.Reference` with `Effect.provideService`; and code nobody uses, which is best moved by deleting it. If clients stay open across a release, this is also the time to teach them to say "please refresh": the old client has to know it before the new server arrives.

Prove each one like any other codemod (phase 5). The error count stays at zero, or it is taken back.

A clean type check is not enough for these early codemods, since the types can get weaker without an error. Three things to look at:

- **An error type that became `any`.** Effect's language service has a rule for `any` in the error channel. Make its list once now, and compare after every codemod that touches signatures, on version 4 too.
- **Uses the codemod did not see,** such as a module that is loaded with `import()`. The code reads the default value and nobody notices. Put that form into the "before" file.
- **`Effect.fn` and parameters with a default.** Functions with a default and no type, such as `limit = 20`, gave us type errors as `Effect.fn`. With `limit: number = 20` they convert.

## What cost us most here

- **We recorded answers without their inputs.** They could not be played again on version 4, and had to be recorded a second time.
- **We recorded too much.** Whole histories of slow suites were begun and never finished. Record what leaves the program: answers, rows, messages, requests to others. Then stop.
- **The database came last in our plan, as a small piece.** It was a large one, and we did it type by type. One query on the first day shows the whole of it.
