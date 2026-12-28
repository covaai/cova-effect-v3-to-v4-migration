import { Effect, Metric } from "effect"

const show = (label: string, boundaries: ReadonlyArray<number>) =>
  Effect.gen(function*() {
    const pages = Metric.histogram(label, { boundaries: Metric.boundariesFromIterable(boundaries) })
    yield* Metric.update(pages, 0)
    yield* Metric.update(pages, 3)
    const state = yield* Metric.value(pages)
    console.log(label, Array.from(state.buckets).map(([upTo, count]) => `up to ${upTo}: ${count}`).join(", "))
  })
Effect.runPromise(Effect.gen(function*() {
  yield* show("from 0:  ", [0, 5, 10])
  yield* show("from 0.5:", [0.5, 5, 10])
}))
