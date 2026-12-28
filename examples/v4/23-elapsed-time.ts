import { Clock, Effect } from "effect"

const realNow = Date.now
const measure = (label: string, now: Effect.Effect<bigint>) =>
  Effect.gen(function*() {
    const start = yield* now
    Date.now = () => realNow() + 60_000
    const end = yield* now
    Date.now = realNow
    console.log(label, Math.round(Number(end - start) / 1e9))
  })

Effect.runPromise(Effect.gen(function*() {
  yield* measure("currentTimeNanos:  ", Clock.currentTimeNanos)
  yield* measure("monotonicTimeNanos:", Clock.monotonicTimeNanos)
}))
