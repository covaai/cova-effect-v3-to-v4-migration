import { Cause, Effect } from "effect"

const kind = (error: unknown) => {
  const tag = (error as { readonly _tag?: string })._tag
  return tag === "TimeoutException" ? "timed out" : `something else (${tag})`
}
const kindByGuard = (error: unknown) => Cause.isTimeoutError(error) ? "timed out" : "something else"

Effect.runPromise(Effect.never.pipe(Effect.timeout("10 millis"), Effect.flip)).then((error) => {
  console.log("left as it was:", kind(error))
  console.log("by the guard:  ", kindByGuard(error))
})
