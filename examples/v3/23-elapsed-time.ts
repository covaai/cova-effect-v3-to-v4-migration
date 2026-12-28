import { Clock, Effect } from "effect"

const realNow = Date.now
const program = Effect.gen(function*() {
  const start = yield* Clock.currentTimeNanos
  Date.now = () => realNow() + 60_000 // the machine's clock is put a minute ahead
  const end = yield* Clock.currentTimeNanos
  Date.now = realNow
  console.log("seconds that seem to have passed:", Math.round(Number(end - start) / 1e9))
})
Effect.runPromise(program)
