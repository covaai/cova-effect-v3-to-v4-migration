import { Effect, Layer, ManagedRuntime } from "effect"

const runtime = ManagedRuntime.make(Layer.empty)
let finished = false
const work = runtime.runPromiseExit(Effect.sleep("30 millis").pipe(Effect.andThen(Effect.sync(() => { finished = true }))))
await runtime.dispose()
const exit = await work
console.log("work under way when the runtime closed:", exit._tag, "| finished:", finished)
