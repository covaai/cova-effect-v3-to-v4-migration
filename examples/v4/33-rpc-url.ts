import { Effect, Layer, Schema } from "effect"
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http"
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "effect/rpc"

const Users = RpcGroup.make(Rpc.make("count", { success: Schema.Number }))
const url = "http://localhost/rpc"

const call = (label: string, options: Parameters<typeof RpcClient.layerProtocolHttp>[0]) => {
  const spy = Layer.succeed(FetchHttpClient.Fetch, (input) => {
    console.log(label, String(input))
    return Promise.resolve(new Response("[]", { status: 500 }))
  })
  const protocol = RpcClient.layerProtocolHttp(options).pipe(
    Layer.provide([FetchHttpClient.layer.pipe(Layer.provide(spy)), RpcSerialization.layerJson])
  )
  return Effect.runPromiseExit(
    Effect.scoped(Effect.flatMap(RpcClient.make(Users), (client) => client.count())).pipe(Effect.timeout("300 millis"), Effect.provide(protocol))
  )
}

await call("posts to:", { url })
await call("with the address set last, posts to:", {
  url,
  transformClient: HttpClient.mapRequest(HttpClientRequest.setUrl(url))
})
process.exit(0)
