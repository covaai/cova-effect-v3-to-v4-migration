import { Effect, Schema } from "effect"
import { SqlSchema } from "effect/sql"

const query = {
  Request: Schema.String,
  Result: Schema.Struct({ id: Schema.String }),
  execute: () => Effect.succeed([])
}

const show = (label: string, effect: Effect.Effect<unknown, unknown>) =>
  Effect.map(Effect.exit(effect), (exit) => console.log(label, exit._tag, String(exit._tag === "Success" ? exit.value : exit.cause)))

Effect.runPromise(Effect.gen(function*() {
  yield* show("findOne:      ", SqlSchema.findOne(query)("nobody"))
  yield* show("findOneOption:", SqlSchema.findOneOption(query)("nobody"))
}))
