import { Schema } from "effect"

class Refused extends Schema.TaggedError<Refused>()("Refused", { reason: Schema.String }) {}
const error = new Refused({ reason: "the room is taken" })
console.log("message:", JSON.stringify(error.message))
console.log("encoded:", JSON.stringify(Schema.encodeSync(Refused)(error)))

class Spoken extends Schema.TaggedError<Spoken>()("Spoken", { reason: Schema.String }) {
  override get message() {
    return this.reason
  }
}
console.log("with a message of its own:", JSON.stringify(new Spoken({ reason: "the room is taken" }).message))
