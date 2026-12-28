import { Either, Schema } from "effect"

const RoomPatch = Schema.Struct({
  name: Schema.optional(Schema.String),
  closedUntil: Schema.optional(Schema.NullOr(Schema.String))
})
const patch = Schema.encodeSync(RoomPatch)({ name: "Blue room", closedUntil: undefined })
console.log("on the wire:", JSON.stringify(patch))

// The other way round: null for a key that can be missing
const read = Schema.decodeUnknownEither(RoomPatch)({ name: null })
console.log("null for name:", Either.isRight(read) ? read.right : "refused")
