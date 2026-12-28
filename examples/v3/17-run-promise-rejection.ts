import { Data, Effect } from "effect"

class NotFound extends Data.TaggedError("NotFound")<{ readonly id: string }> {}

try {
  await Effect.runPromise(Effect.fail(new NotFound({ id: "a" })))
} catch (error) {
  console.log("instanceof NotFound:", error instanceof NotFound)
  console.log("name:", (error as Error).name)
}
