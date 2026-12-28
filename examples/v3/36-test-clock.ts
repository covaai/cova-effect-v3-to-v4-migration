import { Clock, Effect, Fiber, TestClock, TestContext } from "effect"

// The code under test: it forks a job, and the job reads the time when it starts
const program = Effect.gen(function*() {
  let startedAt: number | undefined
  const fiber = yield* Effect.fork(Effect.gen(function*() {
    yield* Effect.yieldNow()
    yield* Effect.yieldNow()
    startedAt = yield* Clock.currentTimeMillis
    yield* Effect.sleep("30 seconds")
  }))
  yield* TestClock.adjust("90 seconds")
  const done = (yield* Fiber.poll(fiber))._tag === "Some"
  console.log("the job started at", startedAt, "| finished:", done)
})
Effect.runPromise(program.pipe(Effect.provide(TestContext.TestContext)))
