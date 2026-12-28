import { Result, Schema } from "effect"

const fields = { id: Schema.String, address: Schema.Struct({ street: Schema.String }) }
const show = (label: string, decode: (value: unknown) => Result.Result<unknown, unknown>) => {
  console.log(label)
  console.log("  a key too many outside:", Result.isSuccess(decode({ id: "a", address: { street: "b" }, extra: 1 })) ? "taken" : "refused")
  console.log("  a key too many inside: ", Result.isSuccess(decode({ id: "a", address: { street: "b", extra: 1 } })) ? "taken" : "refused")
}

const Annotated = Schema.Struct(fields).annotate({ parseOptions: { onExcessProperty: "error" } })
show("the annotation, as it was", (value) => Schema.decodeUnknownResult(Annotated)(value))
show("the option on the call", (value) => Schema.decodeUnknownResult(Schema.Struct(fields), { onExcessProperty: "error" })(value))
