import { Result, Schema } from "effect"

const show = (label: string, schema: Schema.Codec<unknown, unknown>) => {
  const result = Schema.decodeUnknownResult(schema)({ id: "a" })
  console.log(label, Result.isSuccess(result) ? result.success : `refused: ${result.failure.message.replace(/\n\s*/g, " ")}`)
}
show("Unknown:             ", Schema.Struct({ id: Schema.String, extra: Schema.Unknown }))
show("optionalKey(Unknown):", Schema.Struct({ id: Schema.String, extra: Schema.optionalKey(Schema.Unknown) }))
