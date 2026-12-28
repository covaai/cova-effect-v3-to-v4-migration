# Moving from Effect 3 to Effect 4: a guide

Ten steps, and what behaves differently after the type errors are gone.

28 December 2026, the engineering team at [Cova](https://cova.ai)

This guide is for an engineer who has to move an Effect 3 codebase to Effect 4. It is our thank you to the people who make Effect. Read [Effect's own migration notes][migration] first, because they say what replaces what. This guide adds an order of work, and differences that show only when you run both versions.

### How we went about it

Cova is an AI platform for insurance: 13.5 million lines of code, with a server written with Effect. We did the work in December 2026.

- **We recorded the old behaviour first.** 827 recordings hold what version 3 answered and what it wrote.
- **We changed the version and counted.** The type checker printed 283,540 type errors in 13,921 files.
- **We wrote codemods for the changes that have one right answer,** ran them over all the code and counted often. A codemod is a script that rewrites code. By the end we had more than 90.
- **We did the rest case by case.** For the last 1,605 type errors, an AI agent read the code and decided what it should say. The count reached zero on the fifth night.
- **We compared version 4 with the recordings.** Where they differed, we either put the code right or wrote the difference down with its reason.

[How We Moved Cova][how-we-did-it] tells that story. This guide is for doing it yourself, and [the skill][skill] beside it gives a coding agent the same work as instructions.

### The route in ten steps

1. **[Decide whether and when.](#1-decide-whether-and-when)** All Effect packages move together.
2. **[Record what your app does on version 3,](#2-record-what-your-app-does-on-version-3)** before you touch anything.
3. **[Do early what version 3 allows.](#3-do-early-what-version-3-allows)** It already knows some of the new names.
4. **[Change the version and count](#4-change-the-version-and-count)** the type errors, by kind.
5. **[Write a codemod for what comes up most.](#5-write-a-codemod-for-what-comes-up-most)** Run it and count again.
6. **[Do the rest case by case,](#6-do-the-rest-case-by-case)** starting with the code that everything else uses.
7. **[Check every Effect function whose name stayed.](#7-check-every-effect-function-whose-name-stayed)** Some do something else now.
8. **[Check the database, RPC and HTTP.](#8-check-the-database-rpc-and-http)**
9. **[Read each red test before you change it.](#9-read-each-red-test-before-you-change-it)**
10. **[Compare, merge and release.](#10-compare-merge-and-release)**

[Section 11](#11-look-it-up-by-what-you-see) is for looking things up when something seems wrong. A number such as (05) names a file in the [`examples`][examples] folder. Each example ran on Effect 3.22.6 and on 4.2.2.

## 1 Decide whether and when

**Why move.** Effect's makers now build [new features only for version 4][beta], and will [support it until at least September 2029][ga]. Version 3 [is still maintained][beta], and got a patch release in December 2026.

**It is one change.** An effect made with version 3 doesn't run in version 4, or the other way round: both answer `Not a valid effect`. If you can't move everything at once, install version 3 under a second name (`"effect-v3": "npm:effect@3.22.6"`) and hand over plain promises and plain data between the two halves ([`two-versions`][examples]). We moved everything together.

**Before you start, check three things:**

- **Every `@effect/*` package you use has a place in version 4.** Platform, RPC, SQL and others [are now part of `effect`][consolidation]. The separate packages that remain carry the same version number as `effect` itself, except tools such as `@effect/tsgo`.
- **Your other libraries accept version 4.** Look for `effect` among their peer dependencies.
- **Which parts you use are marked unstable.** `effect/sql`, `effect/rpc`, `effect/http` and others [may change in a minor release][unstable], so pin an exact version.

Examples written during the beta use names that were changed again before the release, such as `ServiceMap` and `effect/unstable/http`. Trust the code in your own `node_modules/effect`, which also holds an `AGENTS.md` and worked examples.

## 2 Record what your app does on version 3

When the type errors are gone, the pieces fit together. That doesn't tell you whether they still do the same thing. Version 3 can tell you, as long as you ask before you change it. Record these as plain files:

- **What you answer:** each endpoint's status, headers and body, for a refusal as well as a success.
- **What you write:** database rows, queue messages, files, and any JSON Schema you give to somebody else.
- **What you read:** saved records of every age. The new version has to read what the old one wrote.
- **Text that others match on:** error names, log fields, metric names, setting names.
- **Times:** how often a schedule runs in an hour, and what your date calculations give on the nights the clocks change.

Fix the clock and the ids while you record. Then record twice on version 3. The two sets have to be the same, file for file. If they differ, something in them varies by itself, and you would later blame version 4 for it.

Keep a second checkout on version 3, installed, until after the release. Ten lines run in both places settle many a question.

## 3 Do early what version 3 allows

Some of the work can be done, tested and released while you are still on version 3. This code is the same on both versions (00):

```ts
const first = note("start").pipe(
  Effect.andThen(book("red")),  // was zipRight
  Effect.tap(note("done"))      // was zipLeft
)
const second = book("blue").pipe(
  Effect.catchIf(isBlue, () => Effect.succeed("blue is taken"))  // was catchSome
)
const third = Effect.die(new Error("no such room"))              // was dieMessage
```

A `FiberRef` of your own that is only changed with `Effect.locally` can become a `Context.Reference`, read as a service and changed with `Effect.provideService`. `FiberRef.set` has no counterpart: a new value now holds [only for the effect you provide it to][fiberref]. Rewrite each place that uses `set` by its purpose.

Write the codemods for these first. You learn how to test one while everything still runs.

## 4 Change the version and count

1. **Change only the version.** Set `effect` and the `@effect/*` packages you keep to the same exact number, take out the ones that are now part of `effect`, and commit that alone. "Latest" doesn't do it: the packages that were merged still have a version 3 release under that label. `npm ls effect` has to show one version.
2. **Run the type checker once and keep all of its output.** Let it print every type error without colours.
3. **Sort the type errors by kind.** The longest list tells you what to do next.

```sh
npx tsc --noEmit --pretty false > errors.txt
grep -c "error TS" errors.txt
grep -o "error TS.*" errors.txt | sort | uniq -c | sort -rn | head -40
```

Look each name up in Effect's [list of what replaces what][list]. It is very long, so search it and don't read it from the top. For schemas, [the schema notes][schema-notes] also say which changes a script can make and which need a person. If you use [`@effect/tsgo`][tsgo], its `outdatedApi` message names the replacement next to the type error.

**What the count tells you.** One mistake can print several type errors, and one type error can hide others: when the checker doesn't understand a call, it says nothing about what hangs on its result. So a good codemod can leave the total where it was. Compare the kinds, not only the total. Ours went from 283,540 to 103,261, 50,237, 5,926 and 1,605, and to 0 on the fifth night.

## 5 Write a codemod for what comes up most

A codemod is right when the new form means the same and the code around it says which form to use. Here is the heart of [one of 106 lines][codemod].

```js
// version 3's name -> version 4's, where a rename is all it takes
const RENAMES = {
  Effect: { catchAll: "catch", catchAllCause: "catchCause" }
}
const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)

const visit = (node) => {
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
    const module = imported.get(node.expression.text)  // by the file's imports
    const next = RENAMES[module]?.[node.name.text]
    if (next) edits.push([node.name.getStart(file), node.name.end, next])
  }
  ts.forEachChild(node, visit)
}
visit(file)
// Then apply the edits from the end of the file to its start: none moves another
```

- **Parse the code; don't search it as text.** TypeScript's own parser is enough for most codemods. [ts-morph][ts-morph] wraps the same compiler and helps when a codemod has to ask for a type. TypeScript 7 no longer has this JavaScript interface, so install version 6 beside it.
- **Follow the imports.** `import { Effect as Fx }` has to work, and somebody else's `catchAll` has to stay.
- **Change only the characters that differ.** Printing the whole file again loses its layout and fills the review with noise.
- **Compare old and new before you rename.** A new name often takes its arguments in another way. The skill has [a script for it][compare].
- **When the codemod can't know the answer, let it list the place** and leave the code alone. This one lists every `Effect.fork` (section 6).

**Test it before you trust it:** a file before and a file after, with things in it that must stay, and a second run that changes nothing. Then run it over the whole codebase, count again, and let somebody else read a sample of the changes. The skill has [the whole loop][skill-loop].

**Some codemods may run only once.** On version 3 `SqlSchema.findOne` gave an `Option`. That is now `findOneOption`, and `findOne` is the name of the one that fails when there is no row. A second run of such a rename changes the new code too.

**Leave these to somebody who reads the code:** a line whose right form depends on what it was meant to do, such as adding hours to a date (section 7.1); code that decides what to do with a failure or an interruption; and anything behind a cast, where the type checker can't say whether the codemod was right. Never let a codemod add a cast to make a type error go away.

## 6 Do the rest case by case

**Start before the codemods are finished, with the code that everything else uses.** One type error in a shared schema or service shows up in every file that imports it. Split the work by file, so that no file is in two people's hands. The skill says [how to divide it and what to hand over][skill-cases].

**Decide these once, before you split the work,** because each comes up everywhere:

- which fork replaces each `Effect.fork` and `Effect.forkDaemon`, and when a fork has to start at once ([forking][forking], section 7.2);
- `Schema.optional` or `Schema.optionalKey` for a field that can be missing (section 7.4);
- whether a layer provided in two places is built once or twice ([layers][layers]);
- what your code calls the parts of a failure ([cause][cause]) and of a `Result`.

**Add no casts and no file that brings the old names back.** A service that nobody provides is a type error. With `as any` over it, it is a failure in front of a user.

**Look for types that have become `any` by themselves.** `InstanceType<typeof Rooms>` gave the type of the service `Rooms` on version 3. On version 4 it is `any`, and the type checker says nothing about any code behind it. Write `Rooms["Service"]` in its place (43).

## 7 Check every Effect function whose name stayed

The type checker finds names that are gone. It says nothing when a name stayed, the types still fit, and the function does something else. Effect's list is about names that changed, so look yourself at the ones that stayed, among them `Random.nextIntBetween`, `DateTime.add`, `Queue.shutdown` and `Cache.make`.

So make a list of the Effect functions you use. The skill's [`inventory.mjs`][inventory] prints each one with the number of uses and what became of the name. For each one that stayed, read its description in both versions, or run ten lines in both. Look at the ones below first. Section 11 lists more.

### 7.1 Time and random numbers

**Adding hours to a date now counts hours that really pass.** Version 3 moved the clock on the wall. Version 4 [adds elapsed time][dt-add], and only days, weeks, months and years follow the calendar. In Sydney the clocks skip an hour on 4 October 2026 (05):

```ts
DateTime.add(midnight, { hours: 9 })      // version 3: 09:00, version 4: 10:00
DateTime.setParts(midnight, { hour: 9 })  // version 4: 09:00
```

"Nine hours later" is right for a reminder and "at nine o'clock" is right for an opening time. Read each call, and test it on a night the clocks change.

**A random whole number can now be the highest one you give.** The range [includes both ends][random] unless you ask otherwise (01):

```ts
Random.nextIntBetween(0, 3)  // version 3: 0 to 2, version 4: 0 to 3
Random.nextIntBetween(0, 3, { halfOpen: true })  // version 4: 0 to 2
```

Used to pick from a list, the old line now sometimes picks nothing.

### 7.2 Fibers, and what two callers share

**A forked fiber starts a little later.** On both versions the fork returns first, and the new fiber runs after it. On version 3 that was so soon that a caller waiting for your answer already found the forked work done. On version 4 it isn't done yet (13). Wait for the fiber, or for a signal from it. Where neither fits, pass [`{ startImmediately: true }`][fork-options].

**A fiber forked inside a concurrent `Effect.forEach` ends with that round of the loop** when it is a `forkChild` (24). Fork it into a scope that lives long enough:

```ts
const scope = yield* Effect.scope
yield* Effect.forEach(names, (name) => Effect.forkIn(write(name), scope), {
  concurrency: 2
})
```

**A cache now reads with the services of whoever asks first,** and [keeps that answer for everyone][cache]. Version 3 used the services the cache was made with. Where the lookup depends on what the caller brings, the second one gets the first one's answer (14):

```ts
// lookup finds a text in the caller's Language, which is English by default.
// The first caller reads French. The second reads German, and gets the French text
const texts = yield* Cache.make({ ...options, lookup })

// Both get the English text, as on version 3
const english = yield* Cache.make({
  ...options,
  lookup: (key: string) => Effect.provideService(lookup(key), Language, "English")
})
```

Provide the service in the lookup itself, or make what the caller brings a part of the key. The option `requireServicesAt: "construction"` doesn't do this: it changes the types, and the lookup still uses the first caller's services. `Effect.cachedWithTTL` works the same way as the cache. To check one, ask twice as two callers and look at what the second one gets.

### 7.3 Queues

**`Queue.shutdown` no longer ends a stream normally.** The stream that reads from the queue is now interrupted, and what it had collected is lost with it (07). Items that nobody has read are thrown away, as they were on version 3. There is a new way to say "that was the last one":

```ts
const queue = yield* Queue.unbounded<string, Cause.Done>()
yield* Queue.offer(queue, "last")
yield* Queue.end(queue)  // the reader gets "last", and then its stream ends
```

[`Queue.end`][queue-end] is right after normal work and [`Queue.shutdown`][queue-shutdown] is right for giving up.

**`Queue.takeAll` now waits until there is something to take.** On an empty queue version 3 gave an empty list. [`Queue.clear`][queue-clear] does that now (41).

### 7.4 Schemas

**Blank text can turn into 0.** `NumberFromString` now does what JavaScript's `Number()` does (09):

| Text | NumberFromString, version 3 | NumberFromString, version 4 | FiniteFromString, version 4 |
|---|---|---|---|
| `""` or `" "` | refused | 0 | 0 |
| `"12abc"` | refused | NaN | refused |
| `"Infinity"` | Infinity | Infinity | refused |

**Table 7.1:** What each schema makes of the same text.

Where a blank must be refused, ask for a character first:

```ts
const Amount = Schema.String.check(Schema.isPattern(/\S/u)).pipe(
  Schema.decodeTo(Schema.Finite, SchemaTransformation.numberFromString)
)
```

**Some schemas kept their name and no longer read text.** `Schema.Date`, `DateTimeUtc`, `BigInt` and `URL` now expect a value that is already a date, a `bigint` or a URL. `Option`, `Duration` and the collections changed in the same way. The ones that read text are `DateFromString`, `DateTimeUtcFromString`, `BigIntFromString` and `URLFromString` (38). Effect's list has them, and [old code can still pass the type checker][schema-date]. A codemod can rename them, but run it only once.

**A key set to `undefined` can arrive as `null`.** It happens where Effect uses [`Schema.toCodecJson`][to-codec-json] for you: in RPC, in HTTP APIs, in every `schemaBodyJson` of the HTTP client and server, and in `HttpServerResponse.schemaJson` (10):

```ts
const RoomPatch = Schema.Struct({
  name: Schema.optional(Schema.String),
  closedUntil: Schema.optional(Schema.NullOr(Schema.String))
})
// { name: "Blue room", closedUntil: undefined }
// version 3 sends {"name":"Blue room"}
// version 4 sends {"name":"Blue room","closedUntil":null}
```

If `null` means "clear this field" to the other side, renaming a room clears its date. Leave the key out when there is nothing to say. With `Schema.optionalKey` and TypeScript's `exactOptionalPropertyTypes`, the type checker finds the places.

The other way round, `null` for a `Schema.optional` field is now read as `undefined`. Version 3 refused it, as `Schema.optionalKey` does now.

**`"NaN"` now counts as a number in JSON.** So does `"Infinity"`. It happens in the same places, so also when you read somebody else's answer with `HttpClientResponse.schemaBodyJson`. `Schema.Finite` refuses both (40). With `Schema.fromJsonString`, none of the three has changed.

**A schema can become stricter or looser about keys.** A missing key of type `Unknown` is [now refused][missing-key] (30). An `onExcessProperty` written as an annotation is no longer read, so unknown keys are accepted again; give it to the decoding call (31).

### 7.5 Errors, settings and logs

**An error's text can be empty.** Version 3 wrote the fields of a `Schema.TaggedError` into its `message`. Version 4 leaves the message to you (21):

```ts
class Refused extends Schema.TaggedError<Refused>()("Refused", {
  reason: Schema.String
}) {
  override get message() { return this.reason }
}
```

**A comparison with an old error name as text never matches.** `"TimeoutException"` is now `"TimeoutError"`. Where the code doesn't know the error's type, the type checker says nothing. Search for the old names as text, and use the guards, such as [`Cause.isTimeoutError`][is-timeout] (18).

**A setting that is set to nothing counts as missing.** With `GREETING=""`, version 3 read an empty text. Version 4 [uses the default, or fails if there is none][config-empty] (15). Look through each environment for settings with an empty value before the release. To keep version 3's reading, provide `ConfigProvider.fromEnv({ preserveEmptyStrings: true })`.

**Your own logger can take the log lines out of your traces.** [`Logger.layer`][logger-layer] replaces all loggers, and one of them writes each line to its span. Keep it with `Logger.layer([mine, Logger.tracerLogger])` (27).

**Effect's own spans have other names, and more of them fail.** `http.client GET` and `http.server GET` are both `GET` now (`HttpApiClient` adds the route), `RpcClient.free` is `free`, and `sql.execute` is [the name of your database][span-sql]. An answer of 4xx or 5xx [ends the HTTP client's span as failed][span-status], and a 5xx the server's. Neither carries headers unless you ask for them (44). Change your alerts before the release, or keep the HTTP names with [`SpanNameGenerator`][span-name].

## 8 Check the database, RPC and HTTP

### 8.1 What Postgres gives you

Version 4 has [its own Postgres client][pg-types], and some columns arrive as another kind of value (19):

| Column | Version 3 | Version 4 |
|---|---|---|
| `bigint` | `'42'` | `42n` |
| `real` | `0.7` | `0.699999988079071` |
| `date` | a `Date` at midnight | `'2026-10-04'` |
| `time` | `'09:00:00'` | `32400000000n`, in microseconds |
| `numeric`, `timestamptz` | text, a `Date` | the same |

**Table 8.1:** The same values read on both versions. Version 3 with the `pg` driver's own settings.

There is no type error for this when a query says `sql<{ total: string }>`, because nothing compares that type with what arrives. Decode rows with a schema. Before you change any code, run one query on both versions that returns a value of each column type you use, and print what arrives. `JSON.stringify` fails on a `bigint`, so look at what you do with counts.

- **JSON columns:** give `sql.json` the value, not its text. Text is now stored as a JSON string (32).
- **A type without a reader,** such as `tsvector`: the query fails. Cast it to text in the query (42).
- **No row:** `SqlSchema.findOne` [fails][find-one]. `findOneOption` gives you the `Option` you had (20).
- **A transaction that Postgres has already given up** now [fails at `COMMIT`][pg-commit].
- **A number is sent to Postgres [as a number][pg-parameter].** Version 3 sent text, and Postgres chose the type. So a number compared with a text column is now refused. Give such a query a string.

We read the last two in the source, and there is no example of them.

### 8.2 Two versions talking to each other

If you have pages or apps that stay open for days, some of them will still run version 3 when your server is on version 4. Effect's RPC messages differ between the versions. This is what a version 3 client gets from a version 4 server (25):

- **A call that succeeds:** the server carries it out, and the client reads the answer.
- **A call that is refused:** it had no outcome after two seconds. A page would keep showing that it is busy.

So make sure that the new server refuses an old client before it does any work, and that the old page asks to be reloaded. Think of the same question for two services that are released at different times, and for messages waiting in a queue.

The RPC client also [puts a slash after the address you give it][rpc-url]: `/rpc` becomes `/rpc/` (33). Check that your server, proxy and firewall accept both, or set the exact address in `transformClient`.

### 8.3 What your HTTP API answers

A `404` now has a small JSON body, and a request that doesn't fit the schema gets an empty `400` (26). For the old empty `404`, use [`HttpApiError.NotFoundNoContent`][not-found]. For a `400` that says what was wrong, add the [`HttpApiMiddleware.ProblemDetails`][problem-details] middleware and give its layer `{ includeDetails: true }`. Its answer has another shape than version 3's, so tell whoever reads it.

## 9 Read each red test before you change it

A test that goes red after the move has one of three reasons:

1. **The test itself is written for version 3,** for example its fake services. Move the test.
2. **It fixed a detail that version 4 does differently,** such as an error's text. Decide whether anybody relies on that detail, then change the test and say why.
3. **The app does something else.** This is what the test is for. Fix the app.

**Tests that pass may have stopped testing.** `expect(error._tag).not.toBe("TimeoutException")` can't fail any more. A check that searches your code for a version 3 name finds nothing and stays green. Search your tests for old names, and give each such check one planted mistake to see it go red.

**Tests with a test clock may move the clock before the work is ready for it.** Version 3 waited until every fiber was asleep. Version 4 [gives other fibers one turn][test-clock] and then moves the clock (36). Work that needs longer misses it. Let the work give a signal right before it sleeps:

```ts
const started = yield* Deferred.make<void>()
const fiber = yield* Effect.forkChild(job(started))  // completes started, then sleeps
yield* Deferred.await(started)
yield* TestClock.adjust("90 seconds")
```

## 10 Compare, merge and release

**Compare.** Put the recorded requests to version 4. For each difference, either put the code right or write it on a list with the reason. You are finished when every difference left is on the list.

**Take in everybody else's changes every day or two.** This is what we would do differently: we waited eight days the first time. An ordinary merge isn't enough, because new version 3 code comes in wherever there is no conflict. Run your codemods over the other side's changes first, then merge the two ([how to do it][skill-merge]).

**Before the release,** check the answer to old pages (section 8.2), settings with an empty value (section 7.5), and the alerts and dashboards that look for an old error, span or metric name. If you may have to go back, version 3 has to read what version 4 has saved. Test that with saved records of each kind.

**After the release,** watch errors by name and compare them with the week before. Look for new names too. The skill has [the release and the way back][skill-release].

## 11 Look it up by what you see

The third column says whether the type checker helps. "Yes" means that it refuses the old line. "The name" means that it reports the old name as gone, and doesn't mention that the new one behaves differently. "No" means that there is no type error at all.

### Time, repetition and lists

| You see | It means | Type error | Do this |
|---|---|---|---|
| A time is an hour out on the night the clocks change | `DateTime.add` [adds elapsed hours][dt-add] | No | `DateTime.setParts` for a time of day (05) |
| A random number is one too high | the range [includes its end][random] | No | `{ halfOpen: true }` (01) |
| A retry or a repeat never stops | `Schedule.upTo` [takes an object][upto]; a bare duration sets no limit | Yes | `{ duration }`. It allows one more run at the exact limit (02) |
| `Schedule.compose` is gone | [Effect's list][list] names no replacement | Yes | To limit retries: `times: 2` beside `schedule` in `Effect.retry`, on version 3 too (45) |
| `Effect.repeat` with a schedule and `until` returns something else | it returns [the last value][repeat]; version 3 gave what the schedule had counted | On its result; no if both are numbers | Read what you do with the result (06) |
| A measured time is far too long | `currentTimeNanos` follows the computer's clock | No | [`Clock.monotonicTimeNanos`][monotonic] (23) |
| `filterMap` gives an empty list | it takes a [`Result`][filter-map], and a stream takes a `Filter` | Yes | Return a `Result`; `Filter.fromPredicateOption` for a stream (03) |
| The two halves of `Array.partition` are swapped | what passes [comes first][partition] | Yes, but not for the order | Return a `Result`, then `const [passes, fails]` (04) |
| Items are gone from a list without duplicates, or from a `HashSet` | `Equal.equals` [compares plain objects and arrays by value][equals] | No | Compare by reference or by a key (39) |

**Table 11.1:** Time, repetition and lists.

### Services, fibers, caches and queues

| You see | It means | Type error | Do this |
|---|---|---|---|
| Forked work has not run yet | a forked fiber [starts later][fork-options] | The name | Wait for it, or `startImmediately` (13) |
| Work forked in a concurrent `forEach` doesn't finish | a child [ends with its parent][fork-options], here one round of the loop | The name | `Effect.forkIn` a longer scope (24) |
| A cached answer is in the wrong language, or was made with another caller's setting | the lookup [uses the first caller's services][cache]; in `cachedWithTTL` too, without a type error | The name | Provide them in the lookup, or put them in the key (14) |
| A stream from a queue is interrupted, and its items are lost | `Queue.shutdown` [no longer ends it normally][queue-shutdown] | No | `Queue.end` (07) |
| A program hangs on an empty queue | `Queue.takeAll` [waits for the first item][take-all] | No | `Queue.clear` (41) |
| A misspelt method of a service has no type error | `InstanceType<typeof Rooms>` is `any` now | No | `Rooms["Service"]` (43) |
| Work stops when a runtime is closed | `ManagedRuntime` [interrupts what still runs][dispose] when it is disposed | No | Wait for the work first (29) |
| Later steps don't run after the first failure | `Effect.all` has [no `validate` or `either` mode][all-mode] | Yes | `mode: "result"`, then collect the failures (34) |

**Table 11.2:** Services, fibers, caches and queues.

### Schemas

| You see | It means | Type error | Do this |
|---|---|---|---|
| A date, a URL or a big number sent as text is refused | the old name [now stands for the value itself][schema-date] | No, for `unknown` input | `Schema.DateFromString` and its like (38) |
| Blank text is read as 0 | [`NumberFromString`][number-from-string] works like `Number()` | No | Refuse blank text first (09) |
| A number is `NaN` though JSON can't hold one | `Schema.Number` reads `"NaN"` from JSON | No | `Schema.Finite` (40) |
| A field was cleared that nobody touched | `undefined` [is sent as `null`][to-codec-json] | No | Leave the key out (10) |
| `null` is accepted where a key can be missing | `Schema.optional` [reads it as `undefined`][to-codec-json] | No | `Schema.optionalKey` refuses it (10) |
| `Missing key` | a key of type `Unknown` [has to be there][missing-key] | No | Put `Schema.optionalKey` around it (30) |
| Extra keys disappear | `Struct` takes one argument | Yes | [`Schema.StructWithRest`][struct-with-rest] (11) |
| Extra keys are accepted | the annotation isn't read | The name | `{ onExcessProperty: "error" }` on the call (31) |
| An id of your own is refused | [`isUUID`][is-uuid] checks the version digit | The name | [`isGUID`][is-guid] checks the shape only (08) |
| `Expected Invoice` when encoding | a class schema [encodes only its own instances][class] | No | `new Invoice(...)` (22) |
| A JSON Schema has lost its `pattern` | only an expression [with the `u` flag][is-pattern] is written out | The name | `/^[A-Z]{3}$/u` (12) |

**Table 11.3:** Schemas.

### Errors, settings, logs and metrics

| You see | It means | Type error | Do this |
|---|---|---|---|
| An error with no text | a tagged error [no longer writes one][tagged-error] | No | `override get message()` (21) |
| A timeout is handled as an unknown error | the error names changed | No, for text | [`Cause.isTimeoutError`][is-timeout] (18) |
| A saved error differs from a new one as text | `_tag` now comes first | No | Compare values, not text (21) |
| Code that unwraps a rejected promise finds nothing to unwrap | `Effect.runPromise` rejects with [your error itself][squash]; `isFiberFailure` is gone | Only for that name | Use the error as it is (17) |
| A setting is missing though it is set | empty text [counts as missing][config-empty] | The name | Set it, remove it, or keep empty text with `preserveEmptyStrings` (15) |
| A setting changed while running isn't seen | the environment is [read once][config-once] | The name | Provide a `ConfigProvider` of your own (16) |
| Only one of several missing settings is named | [`Config.all`][config-all] stops at the first | The name | Read them one by one to list all (35) |
| Log lines are missing from traces | your logger [replaced the one that writes them][logger-layer] | The name | Add `Logger.tracerLogger` (27) |
| Failed spans jump, or a dashboard for `http.client GET` is empty | the span is `GET` now, and [a 4xx or 5xx ends it as failed][span-status] | No | Change the alerts before the release (44) |
| A histogram has lost its first bucket | boundaries [have to be above zero][boundaries] | The name | Start above 0 (28) |

**Table 11.4:** Errors, settings, logs and metrics.

### Database, RPC, HTTP and tests

| You see | It means | Type error | Do this |
|---|---|---|---|
| A count is a `bigint`, a date is text | [another Postgres client][pg-types] | No | Decode rows with a schema (19) |
| `Cannot decode a value of type OID …` | the client has no reader for this column type | No | Cast to text in the query (42) |
| A JSON column holds text | the value was turned into text first | No | Give `sql.json` the value (32) |
| `NoSuchElementError` from a query | `findOne` [fails without a row][find-one] | On its result | `findOneOption` (20) |
| `COMMIT rolled back an aborted transaction` | an earlier statement [had failed][pg-commit] | No | Let that failure end the transaction |
| `operator does not exist: text = integer` | a number is [sent as a number][pg-parameter] now | No | Give a text column a string |
| An old page keeps waiting after a refusal | RPC messages differ | No | Refuse old clients before any work, and ask for a reload (25) |
| RPC calls to `/rpc` are not found or are redirected | the client [posts to `/rpc/`][rpc-url] | No | Accept both, or set the address in `transformClient` (33) |
| A `404` has a body, a `400` has none | the built-in answers changed | The name | `NotFoundNoContent`, `ProblemDetails` (26) |
| `TestClock.adjust` passes and nothing happened | the work [was not ready for it][test-clock] | The name | Wait for a signal first (36) |

**Table 11.5:** Database, RPC, HTTP and tests.

## Sources and method

Effect's [migration notes][migration] also have pages on [services][services], [errors][error-handling], [the runtime][runtime] and [equality][equality].

**The examples** ran on Node.js 26, with Effect 3.22.6 and 4.2.2. The text above shortens some of them. Types were checked with TypeScript 6.0.3 in strict mode. Links into Effect's code go to 4.2.2, read in December 2026.

**Our figures.** A type error is one line that the type checker prints. The checker runs over two programs that share code and prints some lines twice: of the 283,540, 104,485 are such repeats, and 179,055 are different. Every count was taken this way, without our tests.

[migration]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/MIGRATION.md
[consolidation]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/MIGRATION.md#package-consolidation
[unstable]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/MIGRATION.md#unstable-module-system
[list]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/v3-to-v4.md
[schema-notes]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/schema.md
[services]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/services.md
[cause]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/cause.md
[error-handling]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/error-handling.md
[forking]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/forking.md
[fork-options]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/forking.md#fork-options
[layers]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/layer-memoization.md
[fiberref]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/fiberref.md
[runtime]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/runtime.md
[equality]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/equality.md
[beta]: https://effect.website/blog/releases/effect/40-beta
[ga]: https://effect.website/blog/releases/effect/40
[schema-date]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/schema.md#date-encoded-contract
[equals]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Equal.ts#L126
[test-clock]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/testing/TestClock.ts#L490
[pg-parameter]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/sql/pg/src/PgConnection.ts#L1187
[tsgo]: https://github.com/Effect-TS/tsgo
[ts-morph]: https://ts-morph.com
[dt-add]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/DateTime.ts#L2434
[random]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Random.ts#L200
[upto]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schedule.ts#L1345
[repeat]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/internal/schedule.ts#L82
[monotonic]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Clock.ts#L336
[filter-map]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Array.ts#L3943
[partition]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Array.ts#L4035
[cache]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Cache.ts#L530
[dispose]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/ManagedRuntime.ts#L220
[config-all]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Config.ts#L434
[queue-shutdown]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Queue.ts#L1202
[queue-end]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Queue.ts#L1065
[queue-clear]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Queue.ts#L1276
[take-all]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Queue.ts#L1323
[all-mode]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Effect.ts#L549
[number-from-string]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L10237
[to-codec-json]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L18081-L18083
[missing-key]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/SchemaAST.ts#L2582
[struct-with-rest]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L4269
[is-uuid]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L7041
[is-guid]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L7083
[is-pattern]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L6930
[class]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L17606
[tagged-error]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Schema.ts#L17791
[is-timeout]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Cause.ts#L1434
[squash]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/internal/effect.ts#L310
[config-empty]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/ConfigProvider.ts#L762
[config-once]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/ConfigProvider.ts#L353
[logger-layer]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Logger.ts#L1084
[span-name]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/http/HttpClient.ts#L2398
[span-status]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/http/HttpClient.ts#L784
[span-sql]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/sql/Statement.ts#L1404
[boundaries]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/Metric.ts#L3389
[pg-types]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/sql/pg/src/PgTypes.ts#L1-L30
[pg-commit]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/sql/pg/src/PgClient.ts#L516
[find-one]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/sql/SqlSchema.ts#L123
[rpc-url]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/http/HttpClientRequest.ts#L593
[not-found]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/http-api/HttpApiError.ts#L166
[problem-details]: https://github.com/Effect-TS/effect/blob/effect%404.2.2/packages/effect/src/http-api/HttpApiMiddleware.ts#L557
[examples]: ../examples/README.md
[how-we-did-it]: ../report/How-we-moved-to-Effect-4.md
[codemod]: ../codemod/README.md
[skill]: ../skill/cova-effect-v3-to-v4/SKILL.md
[skill-loop]: ../skill/cova-effect-v3-to-v4/references/05-codemod-loop.md
[skill-cases]: ../skill/cova-effect-v3-to-v4/references/06-case-by-case.md
[skill-merge]: ../skill/cova-effect-v3-to-v4/references/08-take-in-main.md
[skill-release]: ../skill/cova-effect-v3-to-v4/references/09-release-and-back.md
[inventory]: ../skill/cova-effect-v3-to-v4/scripts/inventory.mjs
[compare]: ../skill/cova-effect-v3-to-v4/scripts/compare-names.mjs
