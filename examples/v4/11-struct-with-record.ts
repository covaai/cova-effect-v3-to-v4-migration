import { Schema } from "effect"

// @ts-expect-error version 4's Struct takes one argument
const Row = Schema.Struct({ id: Schema.String }, Schema.Record(Schema.String, Schema.Unknown))
console.log("left as it was:", Schema.decodeUnknownSync(Row)({ id: "a", colour: "red" }))

const Ported = Schema.StructWithRest(Schema.Struct({ id: Schema.String }), [Schema.Record(Schema.String, Schema.Unknown)])
console.log("StructWithRest:", Schema.decodeUnknownSync(Ported)({ id: "a", colour: "red" }))
