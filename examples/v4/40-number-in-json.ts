import { Effect, Schema } from "effect"
import { HttpClientRequest, HttpClientResponse } from "effect/http"

const show = async (label: string, read: (body: string) => Effect.Effect<{ readonly price: number }, unknown>) => {
  console.log(label)
  for (const body of [`{"price":12}`, `{"price":"NaN"}`, `{"price":"Infinity"}`]) {
    const price = await Effect.runPromise(read(body).pipe(
      Effect.match({ onFailure: () => "refused", onSuccess: (offer) => offer.price })
    ))
    console.log(" ", body, price)
  }
}
const answer = (body: string) =>
  HttpClientResponse.fromWeb(HttpClientRequest.get("http://localhost/offer"), new Response(body))

const Offer = Schema.Struct({ price: Schema.Number })
const FiniteOffer = Schema.Struct({ price: Schema.Finite })

await show("Number, from an HTTP answer", (body) => HttpClientResponse.schemaBodyJson(Offer)(answer(body)))
await show("Finite, from an HTTP answer", (body) => HttpClientResponse.schemaBodyJson(FiniteOffer)(answer(body)))
await show("Number, with Schema.fromJsonString", Schema.decodeUnknownEffect(Schema.fromJsonString(Offer)))
