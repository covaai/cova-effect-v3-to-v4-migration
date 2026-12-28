import { Effect, Layer, Schema } from "effect"
import { HttpRouter } from "effect/http"
import { Rpc, RpcGroup, RpcSerialization, RpcServer } from "effect/rpc"

class Refused extends Schema.TaggedError<Refused>()("Refused", { reason: Schema.String }) {}
const Users = RpcGroup.make(
  Rpc.make("rename", { payload: { name: Schema.String }, success: Schema.Void, error: Refused })
)
const handlers = Users.toLayer({
  rename: ({ name }) => name === "" ? Effect.fail(new Refused({ reason: "a name is needed" })) : Effect.sync(() => console.log("(the handler saved it)"))
})
const { handler } = HttpRouter.toWebHandler(
  RpcServer.layerHttp({ group: Users, path: "/rpc", protocol: "http" }).pipe(
    Layer.provide(handlers),
    Layer.provide(RpcSerialization.layerJson)
  ),
  { disableLogger: true }
)

// The same frame, as a version 3 client sends it
const frame = (name: string) => ({ _tag: "Request", id: "1", tag: "rename", payload: { name }, headers: [] })
const post = async (label: string, name: string) => {
  const response = await handler(
    new Request("http://localhost/rpc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(frame(name)) })
  )
  console.log(label, response.status, await response.text())
}
await post("saved:  ", "Ada")
await post("refused:", "")
process.exit(0)
