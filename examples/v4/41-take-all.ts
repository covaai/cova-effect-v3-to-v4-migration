import { Effect, Option, Queue } from "effect"

const program = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string>()
  const taken = yield* Queue.takeAll(queue).pipe(Effect.timeoutOption("50 millis"))
  console.log("takeAll on an empty queue:", Option.isSome(taken) ? taken.value : "still waiting after 50 ms")
  console.log("clear on an empty queue:  ", yield* Queue.clear(queue))
  yield* Queue.offerAll(queue, ["a", "b"])
  console.log("clear on a queue with two:", yield* Queue.clear(queue))
})
Effect.runPromise(program)
