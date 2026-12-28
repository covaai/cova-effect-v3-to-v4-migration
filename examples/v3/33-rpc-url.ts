import { FetchHttpClient } from "@effect/platform"
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "@effect/rpc"
import { Effect, Layer, Schema } from "effect"

const Users = RpcGroup.make(Rpc.make("count", { success: Schema.Number }))
const spy = Layer.succeed(FetchHttpClient.Fetch, (url) => {
  console.log("posts to:", String(url))
  return Promise.resolve(new Response("[]", { status: 500 }))
})
const protocol = RpcClient.layerProtocolHttp({ url: "http://localhost/rpc" }).pipe(
  Layer.provide([FetchHttpClient.layer.pipe(Layer.provide(spy)), RpcSerialization.layerJson])
)
await Effect.runPromiseExit(
  Effect.scoped(Effect.flatMap(RpcClient.make(Users), (client) => client.count())).pipe(Effect.timeout("300 millis"), Effect.provide(protocol))
)
process.exit(0)
