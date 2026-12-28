import { Effect, Queue, Stream } from "effect"

const program = Effect.gen(function*() {
  const queue = yield* Queue.unbounded<string>()
  yield* Effect.fork(Effect.gen(function*() {
    yield* Queue.offer(queue, "first")
    yield* Effect.sleep("10 millis")
    yield* Queue.offer(queue, "last")
    yield* Queue.shutdown(queue)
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

const show = <E>(label: string, effect: Effect.Effect<Iterable<string>, E>) =>
  Effect.map(Effect.exit(effect), (exit) =>
    console.log(label, exit._tag, exit._tag === "Success" ? Array.from(exit.value) : String(exit.cause)))

Effect.runPromise(Effect.zipRight(
  show("a reader is waiting:     ", program),
  show("read after the shutdown: ", readLate)
))
