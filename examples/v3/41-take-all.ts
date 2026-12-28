import { Effect, Queue } from "effect"

const program = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string>()
  console.log("takeAll on an empty queue:", Array.from(yield* Queue.takeAll(queue)))
})
Effect.runPromise(program)
