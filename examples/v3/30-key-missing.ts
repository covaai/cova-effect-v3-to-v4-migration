import { Either, Schema } from "effect"

const Row = Schema.Struct({ id: Schema.String, extra: Schema.Unknown })
const result = Schema.decodeUnknownEither(Row)({ id: "a" })
console.log(Either.isRight(result) ? result.right : `refused: ${result.left.message}`)
