import { Effect, Metric, MetricBoundaries } from "effect"

const pages = Metric.histogram("pages", MetricBoundaries.fromIterable([0, 5, 10]))
const program = Effect.gen(function*() {
  yield* Metric.update(pages, 0)
  yield* Metric.update(pages, 3)
  const state = yield* Metric.value(pages)
  console.log("buckets:", Array.from(state.buckets).map(([upTo, count]) => `up to ${upTo}: ${count}`).join(", "))
})
Effect.runPromise(program)
