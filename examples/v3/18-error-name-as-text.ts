import { Effect } from "effect"

const kind = (error: unknown) => {
  const tag = (error as { readonly _tag?: string })._tag
  return tag === "TimeoutException" ? "timed out" : `something else (${tag})`
}

Effect.runPromise(Effect.never.pipe(Effect.timeout("10 millis"), Effect.flip)).then(
  (error) => console.log(kind(error))
)
