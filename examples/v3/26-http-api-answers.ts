import { HttpApi, HttpApiBuilder, HttpApiEndpoint, HttpApiError, HttpApiGroup, HttpServer } from "@effect/platform"
import { Effect, Layer, Schema } from "effect"

const Api = HttpApi.make("Api").add(
  HttpApiGroup.make("tasks")
    .add(HttpApiEndpoint.get("close", "/close").setUrlParams(Schema.Struct({ id: Schema.NumberFromString })).addError(HttpApiError.NotFound))
)
const Tasks = HttpApiBuilder.group(Api, "tasks", (handlers) =>
  handlers.handle("close", ({ urlParams }) => urlParams.id === 1 ? Effect.void : Effect.fail(new HttpApiError.NotFound())))
const { handler } = HttpApiBuilder.toWebHandler(
  Layer.mergeAll(HttpApiBuilder.api(Api).pipe(Layer.provide(Tasks)), HttpServer.layerContext)
)
for (const id of ["1", "2", "x"]) {
  const response = await handler(new Request(`http://localhost/close?id=${id}`))
  console.log(`id=${id}:`, response.status, JSON.stringify((await response.text()).slice(0, 160)))
}
process.exit(0)
