import { HttpApp, HttpClient, HttpClientResponse, HttpServerResponse } from "@effect/platform"
import { Rpc, RpcGroup, RpcTest } from "@effect/rpc"
import { Effect, Exit, Layer, Schema, Tracer } from "effect"

// Keeps every span that a program makes
const spans: Array<{ name: string; attributes: Map<string, unknown>; exit?: Exit.Exit<unknown, unknown> }> = []
const tracer = Tracer.make({
  span: (name, parent, context, links, startTime, kind) => {
    const kept: (typeof spans)[number] = { name, attributes: new Map() }
    spans.push(kept)
    return {
      _tag: "Span", name, spanId: "s", traceId: "t", parent, context, links, kind, sampled: true,
      attributes: kept.attributes, status: { _tag: "Started", startTime },
      end: (_, exit) => { kept.exit = exit },
      attribute: (key, value) => { kept.attributes.set(key, value) },
      addLinks: () => {}, event: () => {}
    }
  },
  context: (f) => f()
})
const show = async (label: string, program: Effect.Effect<unknown, unknown>) => {
  spans.length = 0
  await Effect.runPromiseExit(program.pipe(Effect.withTracer(tracer)))
  for (const { attributes, exit, name } of spans) {
    const headers = [...attributes.keys()].filter((key) => key.includes(".header.")).length
    console.log(label, JSON.stringify(name).padEnd(20), exit && Exit.isSuccess(exit) ? "ends well " : "ends failed", "headers:", headers)
  }
}

const client = (status: number) =>
  HttpClient.make((request) => Effect.succeed(HttpClientResponse.fromWeb(request, new Response("", { status, headers: { server: "made-up" } }))))
for (const status of [200, 404, 503]) {
  await show(`HTTP client, ${status}:`, client(status).get("http://localhost/rooms/7"))
}

for (const status of [200, 404, 503]) {
  const { handler } = HttpApp.toWebHandlerLayer(HttpServerResponse.text("", { status }), Layer.setTracer(tracer))
  await show(`HTTP server, ${status}:`, Effect.promise(() => handler(new Request("http://localhost/rooms/7", { headers: { accept: "text/plain" } }))))
}

const Rooms = RpcGroup.make(Rpc.make("free", { success: Schema.Number }))
await show("RPC:", Effect.flatMap(RpcTest.makeClient(Rooms), (rpc) => rpc.free()).pipe(
  Effect.provide(Rooms.toLayer({ free: () => Effect.succeed(3) })), Effect.scoped
))
