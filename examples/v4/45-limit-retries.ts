import { Clock, Effect, Fiber, Schedule } from "effect"
import { TestClock } from "effect/testing"

const tries = (label: string, retry: (call: Effect.Effect<never, string>) => Effect.Effect<never, string>) =>
  Effect.gen(function*() {
    const at: Array<number> = []
    const call = Effect.flatMap(Clock.currentTimeMillis, (now) => {
      at.push(now)
      return Effect.fail("busy")
    })
    const fiber = yield* Effect.forkChild(retry(call))
    for (let i = 0; i < 20; i++) yield* TestClock.adjust("50 millis")
    yield* Fiber.interrupt(fiber)
    console.log(label, at.join(", "), "ms")
  }).pipe(Effect.provide(TestClock.layer()))

const waits = Schedule.exponential("50 millis")

// Where the limit belongs to the schedule itself, use Schedule.upTo
await Effect.runPromise(Effect.gen(function*() {
  yield* tries("schedule, times:", Effect.retry({ schedule: waits, times: 2 }))
  yield* tries("upTo:           ", Effect.retry(waits.pipe(Schedule.upTo({ times: 2 }))))
}))
