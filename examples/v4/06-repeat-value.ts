import { Effect, Schedule } from "effect"

let n = 10
const next = Effect.sync(() => ++n)
Effect.runPromise(Effect.repeat(next, { schedule: Schedule.spaced("1 millis"), until: (x) => x === 15 })).then(
  (value) => console.log("counted from 11 until 15, and got:", value)
)
