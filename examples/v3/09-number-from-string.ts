import { Either, Schema } from "effect"

for (const text of ["", " ", "12", "12abc", "NaN", "Infinity"]) {
  const result = Schema.decodeUnknownEither(Schema.NumberFromString)(text)
  console.log(JSON.stringify(text), Either.isRight(result) ? result.right : "refused")
}
