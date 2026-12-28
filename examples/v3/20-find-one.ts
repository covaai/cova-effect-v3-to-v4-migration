import { SqlSchema } from "@effect/sql"
import { Effect, Schema } from "effect"

const findUser = SqlSchema.findOne({
  Request: Schema.String,
  Result: Schema.Struct({ id: Schema.String }),
  execute: () => Effect.succeed([])
})

Effect.runPromiseExit(findUser("nobody")).then((exit) => console.log("no row:", exit._tag, String(exit._tag === "Success" ? exit.value : exit.cause)))
