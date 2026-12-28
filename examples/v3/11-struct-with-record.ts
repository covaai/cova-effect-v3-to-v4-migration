import { Schema } from "effect"

const Row = Schema.Struct({ id: Schema.String }, Schema.Record({ key: Schema.String, value: Schema.Unknown }))
console.log(Schema.decodeUnknownSync(Row)({ id: "a", colour: "red" }))
