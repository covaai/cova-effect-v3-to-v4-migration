import { Statement } from "@effect/sql"
import { PgClient } from "@effect/sql-pg"
// @ts-expect-error the driver has no types for this file
import { prepareValue } from "pg/lib/utils.js"

// What sql.json(value) sends for a jsonb column: the client's own compiler, then the driver's own conversion
const json = Statement.custom<Statement.Custom<"PgJson", unknown, void, void>>("PgJson")
const sent = (value: unknown) => {
  const [, params] = PgClient.makeCompiler().compile(json(value, undefined, undefined), false)
  return prepareValue(params[0])
}
console.log("given text:     ", sent(JSON.stringify({ colour: "red" })))
console.log("given the value:", sent({ colour: "red" }))
