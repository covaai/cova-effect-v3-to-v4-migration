import { Either, Schema } from "effect"

// This order refuses keys it doesn't know, by an annotation of its own
const Order = Schema.Struct({
  id: Schema.String,
  address: Schema.Struct({ street: Schema.String })
}).annotations({ parseOptions: { onExcessProperty: "error" } })

const show = (label: string, value: unknown) => {
  const result = Schema.decodeUnknownEither(Order)(value)
  console.log(label, Either.isRight(result) ? "taken" : "refused")
}
show("a key too many outside:", { id: "a", address: { street: "b" }, extra: 1 })
show("a key too many inside: ", { id: "a", address: { street: "b", extra: 1 } })
