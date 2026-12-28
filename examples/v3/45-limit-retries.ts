import { Clock, Effect, Fiber, Schedule, TestClock, TestContext } from "effect"

// When each try of a call that always fails takes place
const tries = (label: string, retry: (call: Effect.Effect<never, string>) => Effect.Effect<never, string>) =>
  Effect.gen(function*() {
    const at: Array<number> = []
    const call = Effect.flatMap(Clock.currentTimeMillis, (now) => {
      at.push(now)
      return Effect.fail("busy")
    })
    const fiber = yield* Effect.fork(retry(call))
    for (let i = 0; i < 20; i++) yield* TestClock.adjust("50 millis")
    yield* Fiber.interrupt(fiber)
    console.log(label, at.join(", "), "ms")
  }).pipe(Effect.provide(TestContext.TestContext))

const waits = Schedule.exponential("50 millis")

await Effect.runPromise(Effect.gen(function*() {
  yield* tries("compose:        ", Effect.retry(waits.pipe(Schedule.compose(Schedule.recurs(2)))))
  yield* tries("intersect:      ", Effect.retry(waits.pipe(Schedule.intersect(Schedule.recurs(2)))))
  yield* tries("schedule, times:", Effect.retry({ schedule: waits, times: 2 }))
}))
