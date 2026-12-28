import { FetchHttpClient, HttpServer } from "@effect/platform"
import { Rpc, RpcClient, RpcGroup, RpcSerialization, RpcServer } from "@effect/rpc"
import { Effect, Layer, Schema } from "effect"

class Refused extends Schema.TaggedError<Refused>()("Refused", { reason: Schema.String }) {}
const Users = RpcGroup.make(
  Rpc.make("rename", { payload: { name: Schema.String }, success: Schema.Void, error: Refused })
)
const handlers = Users.toLayer({
  rename: ({ name }) => name === "" ? Effect.fail(new Refused({ reason: "a name is needed" })) : Effect.void
})
const { handler } = RpcServer.toWebHandler(Users, {
  layer: Layer.mergeAll(handlers, RpcSerialization.layerJson, HttpServer.layerContext)
})

// What a version 3 client sends
const frame = (name: string) => ({ _tag: "Request", id: "1", tag: "rename", payload: { name }, headers: [] })
const post = async (label: string, name: string) => {
  const response = await handler(
    new Request("http://localhost/rpc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(frame(name)) })
  )
  console.log(label, response.status, await response.text())
}
await post("saved:  ", "Ada")
await post("refused:", "")

// Version 3's client reads the answers version 4's server gives (copied from the version 4 run)
const readsAnswer = async (label: string, answer: string) => {
  const canned = Layer.succeed(FetchHttpClient.Fetch, () => Promise.resolve(new Response(answer, { headers: { "content-type": "application/json" } })))
  const protocol = RpcClient.layerProtocolHttp({ url: "http://localhost/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer.pipe(Layer.provide(canned)), RpcSerialization.layerJson])
  )
  const call = Effect.scoped(Effect.flatMap(RpcClient.make(Users), (client) => Effect.exit(client.rename({ name: "Ada" }))))
  const outcome = await Promise.race([
    Effect.runPromise(call.pipe(Effect.provide(protocol))).then((exit) => exit._tag),
    new Promise((resolve) => setTimeout(() => resolve("no outcome after two seconds"), 2000))
  ])
  console.log(label, outcome)
}
await readsAnswer("version 4's answer to a save:   ", `[{"_tag":"Exit","requestId":"0","exit":{"_tag":"Success","value":null}}]`)
await readsAnswer("version 4's answer to a refusal:", `[{"_tag":"Exit","requestId":"0","exit":{"_tag":"Failure","cause":[{"_tag":"Fail","error":{"_tag":"Refused","reason":"a name is needed"}}]}}]`)
process.exit(0)
