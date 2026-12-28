import { PgTypes } from "@effect/sql-pg"
import { Result } from "effect"

// The bytes that go out for a jsonb parameter, without the version byte in front
const sent = (value: unknown) =>
  new TextDecoder().decode(Result.getOrThrow(PgTypes.encodeParameter(PgTypes.jsonb(value)))?.subarray(1))

console.log("given text:     ", sent(JSON.stringify({ colour: "red" })))
console.log("given the value:", sent({ colour: "red" }))
