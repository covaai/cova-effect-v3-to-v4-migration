import { Data, Effect } from "effect"

// Version 3 already has these forms, and version 4 keeps them: this file is the same in both folders
class Busy extends Data.TaggedError("Busy")<{ readonly room: string }> {}

const log: Array<string> = []
const note = (line: string) => Effect.sync(() => { log.push(line) })
const book = (room: string): Effect.Effect<string, Busy> =>
  room === "blue" ? Effect.fail(new Busy({ room })) : Effect.succeed(`${room} is booked`)
const isBlue = (error: Busy) => error.room === "blue"

const first = note("start").pipe(
  Effect.andThen(book("red")), // was zipRight
  Effect.tap(note("done")) // was zipLeft
)
const second = book("blue").pipe(
  Effect.catchIf(isBlue, () => Effect.succeed("blue is taken")) // was catchSome
)
const third = Effect.die(new Error("no such room")) // was dieMessage

Effect.runPromise(Effect.gen(function*() {
  console.log(yield* first, "|", yield* second, "|", (yield* Effect.exit(third))._tag, "|", log.join(", "))
}))
