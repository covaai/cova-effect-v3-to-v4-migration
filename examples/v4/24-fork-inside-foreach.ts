import { Effect } from "effect"

const written: Array<string> = []
const write = (name: string) =>
  Effect.sleep("20 millis").pipe(Effect.andThen(Effect.sync(() => { written.push(name) })))

const program = Effect.gen(function*() {
  // Each fiber ends with the callback that forked it
  yield* Effect.forEach(["a", "b"], (name) => Effect.forkChild(write(name)), { concurrency: 2 })
  yield* Effect.sleep("60 millis")
  console.log("forkChild:     ", written)

  // Each fiber lives as long as the scope
  const scope = yield* Effect.scope
  yield* Effect.forEach(["a", "b"], (name) => Effect.forkIn(write(name), scope), { concurrency: 2 })
  yield* Effect.sleep("60 millis")
  console.log("forkIn a scope:", written)
})
Effect.runPromise(Effect.scoped(program))
