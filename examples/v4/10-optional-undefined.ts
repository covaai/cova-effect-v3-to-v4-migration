import { Result, Schema } from "effect"

const RoomPatch = Schema.Struct({
  name: Schema.optional(Schema.String),
  closedUntil: Schema.optional(Schema.NullOr(Schema.String))
})
const onTheWire = Schema.encodeSync(Schema.toCodecJson(RoomPatch))
console.log("undefined given:", JSON.stringify(onTheWire({ name: "Blue room", closedUntil: undefined })))
console.log("key left out:   ", JSON.stringify(onTheWire({ name: "Blue room" })))

const Strict = Schema.Struct({
  name: Schema.optionalKey(Schema.String),
  closedUntil: Schema.optionalKey(Schema.NullOr(Schema.String))
})
console.log("optionalKey:    ", JSON.stringify(Schema.encodeSync(Schema.toCodecJson(Strict))({ name: "Blue room" })))

// The other way round: null for a key that can be missing
const read = Schema.decodeUnknownResult(Schema.toCodecJson(RoomPatch))({ name: null })
console.log("null for name:  ", Result.isSuccess(read) ? read.success : "refused")
const readStrictly = Schema.decodeUnknownResult(Schema.toCodecJson(Strict))({ name: null })
console.log("... optionalKey:", Result.isSuccess(readStrictly) ? readStrictly.success : "refused")
