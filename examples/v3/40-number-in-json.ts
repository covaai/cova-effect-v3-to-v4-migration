import { HttpClientRequest, HttpClientResponse } from "@effect/platform"
import { Effect, Schema } from "effect"

const Offer = Schema.Struct({ price: Schema.Number })

// Reads the body of an HTTP answer
for (const body of [`{"price":12}`, `{"price":"NaN"}`, `{"price":"Infinity"}`]) {
  const answer = HttpClientResponse.fromWeb(HttpClientRequest.get("http://localhost/offer"), new Response(body))
  const price = await Effect.runPromise(HttpClientResponse.schemaBodyJson(Offer)(answer).pipe(
    Effect.match({ onFailure: () => "refused", onSuccess: (offer) => offer.price })
  ))
  console.log(body, price)
}
