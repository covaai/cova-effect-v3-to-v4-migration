import { Duration, Effect, Fiber, Schedule, TestClock, TestContext } from "effect"

const callsInAMinute = <Out>(schedule: Schedule.Schedule<Out>) =>
  Effect.gen(function*() {
    let calls = 0
    const poll = Effect.sync(() => { calls++ })
    const fiber = yield* Effect.fork(Effect.repeat(poll, schedule))
    yield* TestClock.adjust("1 minute")
    yield* Fiber.interrupt(fiber)
    return calls
  }).pipe(Effect.provide(TestContext.TestContext))

const everySecond = Schedule.spaced("1 second")

Effect.runPromise(Effect.gen(function*() {
  console.log("upTo(five seconds):", yield* callsInAMinute(everySecond.pipe(Schedule.upTo(Duration.seconds(5)))))
}))
