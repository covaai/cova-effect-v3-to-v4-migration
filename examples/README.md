# Examples

Each example is a pair of small files, one for Effect 3.22.6 in `v3/` and one for Effect 4.2.2 in `v4/`. The version 4 file runs the old line first, where it still runs, and then the new one. What a file prints is beside it with the ending `.txt`. Every name in them is made up.

```sh
cd examples
npm run setup          # once: installs each version in a folder of its own
npm run pair -- 05     # runs example 05 on both versions
npm run pair -- all    # runs them all, and says if one prints something else than its .txt file
npm run types          # checks the types of both folders
```

npm may say that the install scripts of `esbuild` and `msgpackr-extract` are not allowed to run. You can leave them off: the examples don't need them.

A line under `@ts-expect-error` is one that the type checker refuses. We ran them on Node.js 26. The [guide](../guide/README.md) explains each difference and uses the same numbers.

| | Shows | Version 3 | Version 4 |
|---|---|---|---|
| 00 | Forms that both versions have | [code](v3/00-same-on-both.ts), [output](v3/00-same-on-both.txt) | [code](v4/00-same-on-both.ts), [output](v4/00-same-on-both.txt) |
| 01 | A random whole number and its upper bound | [code](v3/01-random-range.ts), [output](v3/01-random-range.txt) | [code](v4/01-random-range.ts), [output](v4/01-random-range.txt) |
| 02 | A schedule with a time limit | [code](v3/02-schedule-up-to.ts), [output](v3/02-schedule-up-to.txt) | [code](v4/02-schedule-up-to.ts), [output](v4/02-schedule-up-to.txt) |
| 03 | `filterMap` on an array and a stream | [code](v3/03-filter-map.ts), [output](v3/03-filter-map.txt) | [code](v4/03-filter-map.ts), [output](v4/03-filter-map.txt) |
| 04 | The order of `Array.partition` | [code](v3/04-partition.ts), [output](v3/04-partition.txt) | [code](v4/04-partition.ts), [output](v4/04-partition.txt) |
| 05 | Nine hours after midnight, on the night the clocks change | [code](v3/05-clock-change.ts), [output](v3/05-clock-change.txt) | [code](v4/05-clock-change.ts), [output](v4/05-clock-change.txt) |
| 06 | What `Effect.repeat` returns | [code](v3/06-repeat-value.ts), [output](v3/06-repeat-value.txt) | [code](v4/06-repeat-value.ts), [output](v4/06-repeat-value.txt) |
| 07 | Ending a queue | [code](v3/07-queue-end.ts), [output](v3/07-queue-end.txt) | [code](v4/07-queue-end.ts), [output](v4/07-queue-end.txt) |
| 08 | An id made from a hash | [code](v3/08-uuid.ts), [output](v3/08-uuid.txt) | [code](v4/08-uuid.ts), [output](v4/08-uuid.txt) |
| 09 | Numbers read from text | [code](v3/09-number-from-string.ts), [output](v3/09-number-from-string.txt) | [code](v4/09-number-from-string.ts), [output](v4/09-number-from-string.txt) |
| 10 | A key set to `undefined`, and a key that arrives as `null` | [code](v3/10-optional-undefined.ts), [output](v3/10-optional-undefined.txt) | [code](v4/10-optional-undefined.ts), [output](v4/10-optional-undefined.txt) |
| 11 | A struct with other keys | [code](v3/11-struct-with-record.ts), [output](v3/11-struct-with-record.txt) | [code](v4/11-struct-with-record.ts), [output](v4/11-struct-with-record.txt) |
| 12 | A pattern in a JSON Schema | [code](v3/12-pattern-in-json-schema.ts), [output](v3/12-pattern-in-json-schema.txt) | [code](v4/12-pattern-in-json-schema.ts), [output](v4/12-pattern-in-json-schema.txt) |
| 13 | When a forked fiber starts | [code](v3/13-fork-start.ts), [output](v3/13-fork-start.txt) | [code](v4/13-fork-start.ts), [output](v4/13-fork-start.txt) |
| 14 | A cache whose lookup depends on the caller | [code](v3/14-cache-context.ts), [output](v3/14-cache-context.txt) | [code](v4/14-cache-context.ts), [output](v4/14-cache-context.txt) |
| 15 | A setting that is set to nothing | [code](v3/15-blank-setting.ts), [output](v3/15-blank-setting.txt) | [code](v4/15-blank-setting.ts), [output](v4/15-blank-setting.txt) |
| 16 | A setting changed while running | [code](v3/16-setting-changed-later.ts), [output](v3/16-setting-changed-later.txt) | [code](v4/16-setting-changed-later.ts), [output](v4/16-setting-changed-later.txt) |
| 17 | What a rejected promise holds | [code](v3/17-run-promise-rejection.ts), [output](v3/17-run-promise-rejection.txt) | [code](v4/17-run-promise-rejection.ts), [output](v4/17-run-promise-rejection.txt) |
| 18 | An error compared by its name | [code](v3/18-error-name-as-text.ts), [output](v3/18-error-name-as-text.txt) | [code](v4/18-error-name-as-text.ts), [output](v4/18-error-name-as-text.txt) |
| 19 | What Postgres values become | [code](v3/19-postgres-values.ts), [output](v3/19-postgres-values.txt) | [code](v4/19-postgres-values.ts), [output](v4/19-postgres-values.txt) |
| 20 | A query with no row | [code](v3/20-find-one.ts), [output](v3/20-find-one.txt) | [code](v4/20-find-one.ts), [output](v4/20-find-one.txt) |
| 21 | The text of a tagged error | [code](v3/21-error-text.ts), [output](v3/21-error-text.txt) | [code](v4/21-error-text.ts), [output](v4/21-error-text.txt) |
| 22 | Encoding a class | [code](v3/22-class-encode.ts), [output](v3/22-class-encode.txt) | [code](v4/22-class-encode.ts), [output](v4/22-class-encode.txt) |
| 23 | Measuring elapsed time | [code](v3/23-elapsed-time.ts), [output](v3/23-elapsed-time.txt) | [code](v4/23-elapsed-time.ts), [output](v4/23-elapsed-time.txt) |
| 24 | Forking inside a concurrent `Effect.forEach` | [code](v3/24-fork-inside-foreach.ts), [output](v3/24-fork-inside-foreach.txt) | [code](v4/24-fork-inside-foreach.ts), [output](v4/24-fork-inside-foreach.txt) |
| 25 | RPC between the two versions | [code](v3/25-rpc-frames.ts), [output](v3/25-rpc-frames.txt) | [code](v4/25-rpc-frames.ts), [output](v4/25-rpc-frames.txt) |
| 26 | What an HTTP API answers | [code](v3/26-http-api-answers.ts), [output](v3/26-http-api-answers.txt) | [code](v4/26-http-api-answers.ts), [output](v4/26-http-api-answers.txt) |
| 27 | Your own logger, and log lines on a span | [code](v3/27-logger-layer.ts), [output](v3/27-logger-layer.txt) | [code](v4/27-logger-layer.ts), [output](v4/27-logger-layer.txt) |
| 28 | A histogram that starts at zero | [code](v3/28-histogram-from-zero.ts), [output](v3/28-histogram-from-zero.txt) | [code](v4/28-histogram-from-zero.ts), [output](v4/28-histogram-from-zero.txt) |
| 29 | Closing a runtime while work runs | [code](v3/29-dispose-runtime.ts), [output](v3/29-dispose-runtime.txt) | [code](v4/29-dispose-runtime.ts), [output](v4/29-dispose-runtime.txt) |
| 30 | A missing key | [code](v3/30-key-missing.ts), [output](v3/30-key-missing.txt) | [code](v4/30-key-missing.ts), [output](v4/30-key-missing.txt) |
| 31 | Unknown keys | [code](v3/31-unknown-keys.ts), [output](v3/31-unknown-keys.txt) | [code](v4/31-unknown-keys.ts), [output](v4/31-unknown-keys.txt) |
| 32 | JSON given as text | [code](v3/32-json-as-text.ts), [output](v3/32-json-as-text.txt) | [code](v4/32-json-as-text.ts), [output](v4/32-json-as-text.txt) |
| 33 | The address an RPC client posts to | [code](v3/33-rpc-url.ts), [output](v3/33-rpc-url.txt) | [code](v4/33-rpc-url.ts), [output](v4/33-rpc-url.txt) |
| 34 | Running all steps and collecting the failures | [code](v3/34-validate-all.ts), [output](v3/34-validate-all.txt) | [code](v4/34-validate-all.ts), [output](v4/34-validate-all.txt) |
| 35 | Several missing settings | [code](v3/35-config-all.ts), [output](v3/35-config-all.txt) | [code](v4/35-config-all.ts), [output](v4/35-config-all.txt) |
| 36 | A test clock and a forked job | [code](v3/36-test-clock.ts), [output](v3/36-test-clock.txt) | [code](v4/36-test-clock.ts), [output](v4/36-test-clock.txt) |
| 37 | A small service, moved whole | [code](v3/37-a-small-service.ts), [output](v3/37-a-small-service.txt) | [code](v4/37-a-small-service.ts), [output](v4/37-a-small-service.txt) |
| 38 | Schemas that no longer read text | [code](v3/38-schemas-from-text.ts), [output](v3/38-schemas-from-text.txt) | [code](v4/38-schemas-from-text.ts), [output](v4/38-schemas-from-text.txt) |
| 39 | Two objects that hold the same | [code](v3/39-equal-by-value.ts), [output](v3/39-equal-by-value.txt) | [code](v4/39-equal-by-value.ts), [output](v4/39-equal-by-value.txt) |
| 40 | `"NaN"` where JSON should hold a number | [code](v3/40-number-in-json.ts), [output](v3/40-number-in-json.txt) | [code](v4/40-number-in-json.ts), [output](v4/40-number-in-json.txt) |
| 41 | Taking everything from an empty queue | [code](v3/41-take-all.ts), [output](v3/41-take-all.txt) | [code](v4/41-take-all.ts), [output](v4/41-take-all.txt) |
| 42 | A column type that the Postgres client can't read | [code](v3/42-column-without-reader.ts), [output](v3/42-column-without-reader.txt) | [code](v4/42-column-without-reader.ts), [output](v4/42-column-without-reader.txt) |
| 43 | The type of a service, taken from its class | [code](v3/43-type-of-a-service.ts), [output](v3/43-type-of-a-service.txt) | [code](v4/43-type-of-a-service.ts), [output](v4/43-type-of-a-service.txt) |
| 44 | The names and the end of the built-in spans | [code](v3/44-span-names.ts), [output](v3/44-span-names.txt) | [code](v4/44-span-names.ts), [output](v4/44-span-names.txt) |
| 45 | A limit on the number of retries | [code](v3/45-limit-retries.ts), [output](v3/45-limit-retries.txt) | [code](v4/45-limit-retries.ts), [output](v4/45-limit-retries.txt) |

**Both versions in one program:** [`both/two-versions.ts`](both/two-versions.ts) shows that an effect made with one version doesn't run in the other, and that a plain promise between them works. Run it with `npm run both`.
