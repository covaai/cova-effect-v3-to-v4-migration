import { Effect } from "effect"

let sent = false
const send = Effect.sync(() => { sent = true })

const handler = Effect.gen(function*() {
  yield* Effect.forkDaemon(send)
  return "answer"
})

Effect.runPromise(handler).then((answer) => {
  console.log(answer, "| the forked work had run:", sent)
})
