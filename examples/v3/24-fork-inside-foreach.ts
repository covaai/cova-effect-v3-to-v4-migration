import { Effect } from "effect"

const written: Array<string> = []
const write = (name: string) =>
  Effect.sleep("20 millis").pipe(Effect.andThen(Effect.sync(() => { written.push(name) })))

const program = Effect.gen(function*() {
  yield* Effect.forEach(["a", "b"], (name) => Effect.fork(write(name)), { concurrency: 2 })
  yield* Effect.sleep("60 millis")
  console.log("written:", written)
})
Effect.runPromise(program)
