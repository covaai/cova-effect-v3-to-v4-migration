import { Effect, Fiber } from "effect"

const run = async (label: string, options?: { readonly startImmediately?: boolean }) => {
  let sent = false
  const send = Effect.sync(() => { sent = true })
  let forked: Fiber.Fiber<void> | undefined
  const handler = Effect.gen(function*() {
    forked = yield* Effect.forkDetach(send, options)
    return "answer"
  })
  const answer = await Effect.runPromise(handler)
  console.log(label, answer, "| the forked work had run:", sent)
  await Effect.runPromise(Fiber.join(forked!))
  console.log(label, "after waiting for the fiber:", sent)
}

await run("forkDetach:            ")
await run("startImmediately: true:", { startImmediately: true })
