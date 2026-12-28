import { Clock, Deferred, Effect } from "effect"
import { TestClock } from "effect/testing"

const run = (label: string, waitForStart: boolean) =>
  Effect.gen(function*() {
    let startedAt: number | undefined
    const started = yield* Deferred.make<void>()
    const fiber = yield* Effect.forkChild(Effect.gen(function*() {
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      startedAt = yield* Clock.currentTimeMillis
      yield* Deferred.succeed(started, undefined)
      yield* Effect.sleep("30 seconds")
    }))
    if (waitForStart) yield* Deferred.await(started)
    yield* TestClock.adjust("90 seconds")
    console.log(label, "the job started at", startedAt, "| finished:", fiber.pollUnsafe() !== undefined)
  }).pipe(Effect.provide(TestClock.layer()))

Effect.runPromise(Effect.gen(function*() {
  yield* run("as it was:        ", false)
  yield* run("waits for a signal:", true)
}))
