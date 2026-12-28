import { Result, Schema, SchemaTransformation } from "effect"

const Filled = Schema.String.check(Schema.isPattern(/\S/u)).pipe(
  Schema.decodeTo(Schema.Finite, SchemaTransformation.numberFromString)
)

const read = (schema: Schema.Codec<number, string>, text: string) => {
  const result = Schema.decodeUnknownResult(schema)(text)
  return Result.isSuccess(result) ? result.success : "refused"
}

console.log("text", "NumberFromString", "FiniteFromString", "blank refused")
for (const text of ["", " ", "12", "12abc", "NaN", "Infinity"]) {
  console.log(JSON.stringify(text), read(Schema.NumberFromString, text), read(Schema.FiniteFromString, text), read(Filled, text))
}
