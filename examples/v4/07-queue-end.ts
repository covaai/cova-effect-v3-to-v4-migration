import { Cause, Effect, Queue, Stream } from "effect"

const leftAsItWas = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string>()
  yield* Effect.forkChild(Effect.gen(function*() {
    yield* Queue.offer(queue, "first")
    yield* Effect.sleep("10 millis")
    yield* Queue.offer(queue, "last")
    yield* Queue.shutdown(queue)
  }))
  return yield* Stream.runCollect(Stream.fromQueue(queue))
})

const ported = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string, Cause.Done>()
  yield* Effect.forkChild(Effect.gen(function*() {
    yield* Queue.offer(queue, "first")
    yield* Effect.sleep("10 millis")
    yield* Queue.offer(queue, "last")
    yield* Queue.end(queue)
  }))
  return yield* Stream.runCollect(Stream.fromQueue(queue))
})

// Nobody reads until after the shutdown
const readLate = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string>()
  yield* Queue.offerAll(queue, ["first", "last"])
  yield* Queue.shutdown(queue)
  return yield* Stream.runCollect(Stream.fromQueue(queue))
})

const show = (label: string, effect: Effect.Effect<ReadonlyArray<string>, unknown>) =>
  Effect.map(Effect.exit(effect), (exit) =>
    console.log(label, exit._tag, exit._tag === "Success" ? exit.value : exit.cause.reasons.map((reason) => reason._tag)))

const program = Effect.gen(function*() {
  yield* show("a reader is waiting:     ", leftAsItWas)
  yield* show("read after the shutdown: ", readLate)
  yield* show("ended with Queue.end:    ", ported)
})

Effect.runPromise(program)
