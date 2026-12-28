import { Duration, Effect, Fiber, Schedule } from "effect"
import { TestClock } from "effect/testing"

const callsInAMinute = <Out>(schedule: Schedule.Schedule<Out>) =>
  Effect.gen(function*() {
    let calls = 0
    const poll = Effect.sync(() => { calls++ })
    const fiber = yield* Effect.forkChild(Effect.repeat(poll, schedule))
    yield* TestClock.adjust("1 minute")
    yield* Fiber.interrupt(fiber)
    return calls
  }).pipe(Effect.provide(TestClock.layer()))

const everySecond = Schedule.spaced("1 second")

Effect.runPromise(Effect.gen(function*() {
  // @ts-expect-error version 4 takes an object
  console.log("left as it was:", yield* callsInAMinute(everySecond.pipe(Schedule.upTo(Duration.seconds(5)))))
  console.log("{ duration }:  ", yield* callsInAMinute(everySecond.pipe(Schedule.upTo({ duration: Duration.seconds(5) }))))
}))
