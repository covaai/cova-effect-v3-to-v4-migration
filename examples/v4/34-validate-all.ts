import { Effect, Result } from "effect"

const run = (label: string, all: (steps: ReadonlyArray<Effect.Effect<string, string>>) => Effect.Effect<unknown, unknown>) =>
  Effect.gen(function*() {
    const ran: Array<string> = []
    const step = (name: string, ok: boolean) =>
      Effect.suspend(() => { ran.push(name); return ok ? Effect.succeed(name) : Effect.fail(`${name} failed`) })
    const exit = yield* Effect.exit(all([step("one", false), step("two", true), step("three", false)]))
    console.log(label, exit._tag, "| ran:", ran)
  })

Effect.runPromise(Effect.gen(function*() {
  // @ts-expect-error version 4 has no "validate" mode
  yield* run("left as it was:", (steps) => Effect.all(steps, { mode: "validate" }))
  yield* run(`mode: "result":`, (steps) =>
    Effect.flatMap(Effect.all(steps, { mode: "result" }), (results) => {
      const failures = results.filter(Result.isFailure).map((result) => result.failure)
      return failures.length === 0 ? Effect.void : Effect.fail(failures)
    }))
}))
