import { Schema } from "effect"

class Refused extends Schema.TaggedError<Refused>()("Refused", { reason: Schema.String }) {}
const error = new Refused({ reason: "the room is taken" })
console.log("message:", JSON.stringify(error.message))
console.log("encoded:", JSON.stringify(Schema.encodeSync(Refused)(error)))
