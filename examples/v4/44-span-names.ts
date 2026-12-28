import { Effect, Exit, Layer, Schema, Tracer } from "effect"
import { HttpClient, HttpClientResponse, HttpEffect, HttpServerResponse } from "effect/http"
import { Rpc, RpcGroup, RpcTest } from "effect/rpc"

const spans: Array<Tracer.NativeSpan> = []
const tracer = Tracer.make({
  span: (options) => {
    const span = new Tracer.NativeSpan(options)
    spans.push(span)
    return span
  }
})
const show = async (label: string, program: Effect.Effect<unknown, unknown>) => {
  spans.length = 0
  await Effect.runPromiseExit(program.pipe(Effect.withTracer(tracer)))
  for (const { attributes, name, status } of spans) {
    const headers = [...attributes.keys()].filter((key) => key.includes(".header.")).length
    const well = status._tag === "Ended" && Exit.isSuccess(status.exit)
    console.log(label, JSON.stringify(name).padEnd(20), well ? "ends well " : "ends failed", "headers:", headers)
  }
}

const client = (status: number) =>
  HttpClient.make((request) => Effect.succeed(HttpClientResponse.fromWeb(request, new Response("", { status, headers: { server: "made-up" } }))))
for (const status of [200, 404, 503]) {
  await show(`HTTP client, ${status}:`, client(status).get("http://localhost/rooms/7"))
}

for (const status of [200, 404, 503]) {
  const { handler } = HttpEffect.toWebHandlerLayer(Effect.succeed(HttpServerResponse.text("", { status })), Layer.succeed(Tracer.Tracer, tracer))
  await show(`HTTP server, ${status}:`, Effect.promise(() => handler(new Request("http://localhost/rooms/7", { headers: { accept: "text/plain" } }))))
}

const Rooms = RpcGroup.make(Rpc.make("free", { success: Schema.Number }))
await show("RPC:", Effect.flatMap(RpcTest.makeClient(Rooms), (rpc) => rpc.free()).pipe(
  Effect.provide(Rooms.toLayer({ free: () => Effect.succeed(3) })), Effect.scoped
))

// Version 3's names and headers, for as long as a dashboard needs them
await show("As before:", client(200).get("http://localhost/rooms/7").pipe(
  Effect.provideService(HttpClient.SpanNameGenerator, (request) => `http.client ${request.method}`),
  Effect.provideService(HttpClient.TracerHeaderFilter, () => true)
))
