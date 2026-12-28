# Phase 7: prove that it still does the same

**Ends when** `node migration/tools/done.mjs migration/done.json` prints VERIFIED on every line, and every difference that is left stands on the list with its reason.

Zero type errors says that the pieces fit together, and not that they do the same as before. Take the checks in this order. The first ones are the cheapest and the most exact.

We reached zero on the fifth night, and that was about the middle of the work. So plan five searches over all the code, each with somebody's name on it, before the first codemod runs:

1. values from the database that arrive as another type
2. functions that kept their name and do something else
3. options that version 4 ignores without a word
4. casts, which tell the type checker to trust the writer
5. tests and stand-ins that still have version 3's form

## 1. The recordings

Run them on version 4. Each difference has one of two ends: the code is put right, or a line goes into `differences.json` saying why the new behaviour is taken. A line covers one place, never a whole file, so that a listed difference cannot hide another one beside it. Expect the same few reasons many times: the order of keys, `null` where nothing was, error names, the text of an error message, statuses of empty answers.

## 2. The tests

Compare with the list of names from phase 3: none missing, none skipped, none renamed without a reason. A test that is red is one of three things. Find out which before you touch it:

| It is | Then |
|---|---|
| A stand-in built the version 3 way: a made-up error, a row with a date as text, a service given as a plain object | Put the stand-in right **first**, see the test fail, and then look at the code: it may still read the old form too |
| A real difference | Mend the code, or list the difference |
| A test of the library's inside | Point it at what your own code promises |

The expected value is the last thing to change. Run the database tests and the slow ones too: a test that has not run on version 4 has not passed. Write down for each test file at which commit it last passed.

## 3. The names that kept their name

No type error, no failing recording, and still another meaning. This is where the faults that reach people come from, and nobody finds them by chance.

Open the guide's list of traps ([section 11](../../../guide/README.md#11-look-it-up-by-what-you-see), with the reasons in section 7), and `inventory.tsv`. For every trap whose name you use: list the places, read each one with the two meanings beside it, and write the verdict into the ledger. Then do the same for the rows "same name" of the modules that deal with time, retries, queues, caches, streams, schemas and random numbers, since the map does not list a changed behaviour. Where reading does not settle it, run the same ten lines on both versions: that is what the version 3 checkout is for.

Give each name you use one of four answers: the same (and why), renamed, renamed and used in another way, gone. "The same" without a sentence that says who compared what is not an answer. `names.tsv` from phase 1 helps, and it sees only the declaration.

Among those that stayed, look first at `Queue.takeAll`, which now waits on an empty queue ([41](../../../examples/v4/41-take-all.ts)), and at `Schema.Number`, which now reads `"NaN"` from JSON ([40](../../../examples/v4/40-number-in-json.ts)). That happens where Effect uses `Schema.toCodecJson` for you: in RPC, in HTTP APIs, and in every `schemaBodyJson` of the HTTP client and server. `Schema.fromJsonString` does as before. Two more are not in the guide. Both were run on 3.22.6 and 4.2.2:

| Name | Version 3 | Version 4 |
|---|---|---|
| `Effect.reduce(list, 0, f)` | works | fails when it runs: the first value has to be a function, `() => 0` |
| `Effect.tapDefect(f)` | hands `f` a cause | hands `f` the error itself |

An example of what only a reader can decide. This line says when an office opens:

```ts
const opens = DateTime.add(midnight, { hours: 9 })
```

On version 3 it moves the clock on the wall by nine hours. On version 4 nine hours really pass. In Sydney, on the Sunday in October when the clocks go forward, that gives ten o'clock. For an office the line has to be `DateTime.setParts(midnight, { hour: 9 })`. For "remind me in nine hours" it is right as it stands. Only the reader knows which was meant.

## 4. Stored data, in both directions

- **Version 4 reads what version 3 wrote.** Take rows of every kind from a copy or from a staging system, read-only, and compare what the two versions make of them. Ids that are not proper UUIDs, dates out of range, empty strings in number fields and old forms of a record are the usual finds. For ids, list every place that makes one, and then everybody who reads it. Test ids are tidy, so tests stay green.
- **Version 3 reads what version 4 wrote.** This decides whether you can go back after the release. It can be checked only once version 4 has written something, so let staging run for a day first.
- **Values from the database driver.** The Postgres client of version 4 hands some columns over as another type: a `bigint` was text and is now a `bigint`, a `date` was a `Date` and is now text. The guide's section 8.1 has the table. Code that decodes rows with a schema fails loudly. Code that casts them goes on with the wrong type, so look at every query that does. A script that holds each field in the code against the real type of its column is worth writing.
- **Whatever is hashed or compared as text:** receipts for a request that is sent twice, cache keys, signatures. Dates and the order of keys are written differently now. Check against values that version 3 made.

## 5. Old clients and new ones

For some minutes or days both will be alive: a page that was open during the release, a phone app, a worker of the old version, a message queued yesterday. Send version 3's recorded requests to the new server, and give the new server's answers to version 3's client. Where they do not understand each other, choose: keep that answer as it was, or make the server refuse the old client before it does any work, in words the client can show ("refresh the page"). The bad case is the third: the server does the work, and the client reports a failure.

Look at unknown fields here too. The server should refuse a request that has one, and the client should read an answer that has one. If the client is as strict as the server, each release that adds a field breaks every open page.

## 6. What the program does beside its answer

List it: messages, mails, updates of an index, counters. Each needs one test that waits until the thing has arrived. After the last change to anything that many parts share, such as transactions, request context or background work, run those tests first. A fault there passes every test that looks only at the answer, since the answer is right. Search the log of every run for errors nobody expected, **also when the run is green**.

## 7. The real thing

Start the production build. Run one session through it that touches each outside system once, the same steps on both versions, and compare what happened: which calls went out, in what order, what was stored, what was logged. Measure the two or three paths from phase 3 again. If version 4 looks slow, print the settings of the open database connection on both sides before believing it.

## Then the list is read

One person reads the whole list of differences as somebody who will be asked about it. What users or other teams will notice goes into the release note.

## What cost us most here

- **We took zero errors for nearly done.** The recordings and the checks were ready, but the five searches above were not planned. Plan them before the first codemod runs.
- **A test that builds the library's data by hand proves little.** It gives the old form to code that reads the old form, and stays green while both are wrong. Build such data with the library's own constructors (phase 3).
