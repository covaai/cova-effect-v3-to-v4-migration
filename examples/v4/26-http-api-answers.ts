import { Effect, Layer, Schema } from "effect"
import { HttpRouter, HttpServer } from "effect/http"
import { HttpApi, HttpApiBuilder, HttpApiEndpoint, HttpApiError, HttpApiGroup, HttpApiMiddleware } from "effect/http-api"

const Api = HttpApi.make("Api").add(
  HttpApiGroup.make("tasks").add(
    HttpApiEndpoint.get("close", "/close", {
      query: Schema.Struct({ id: Schema.FiniteFromString }),
      error: HttpApiError.NotFound
    })
  )
)
const Tasks = HttpApiBuilder.group(Api, "tasks", (handlers) =>
  handlers.handle("close", ({ query }) => query.id === 1 ? Effect.void : Effect.fail(new HttpApiError.NotFound())))
const { handler } = HttpRouter.toWebHandler(
  HttpApiBuilder.layer(Api).pipe(Layer.provide(Tasks), Layer.provide(HttpServer.layerServices)),
  { disableLogger: true }
)
for (const id of ["1", "2", "x"]) {
  const response = await handler(new Request(`http://localhost/close?id=${id}`))
  console.log(`id=${id}:`, response.status, JSON.stringify((await response.text()).slice(0, 160)))
}

// An empty 404 as before, and a 400 that says what was wrong
const Described = HttpApi.make("Described").add(
  HttpApiGroup.make("tasks").add(
    HttpApiEndpoint.get("close", "/close", {
      query: Schema.Struct({ id: Schema.FiniteFromString }),
      error: HttpApiError.NotFoundNoContent
    })
  )
).middleware(HttpApiMiddleware.ProblemDetails)
const DescribedTasks = HttpApiBuilder.group(Described, "tasks", (handlers) =>
  handlers.handle("close", ({ query }) => query.id === 1 ? Effect.void : Effect.fail(new HttpApiError.NotFound())))
const described = HttpRouter.toWebHandler(
  HttpApiBuilder.layer(Described).pipe(
    Layer.provide(DescribedTasks),
    Layer.provide(HttpApiMiddleware.layerProblemDetails({ includeDetails: true })),
    Layer.provide(HttpServer.layerServices)
  ),
  { disableLogger: true }
)
for (const id of ["2", "x"]) {
  const response = await described.handler(new Request(`http://localhost/close?id=${id}`))
  console.log(`changed, id=${id}:`, response.status, JSON.stringify(await response.text()))
}
process.exit(0)
