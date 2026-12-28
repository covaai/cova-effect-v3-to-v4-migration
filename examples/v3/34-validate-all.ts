import { Effect } from "effect"

const ran: Array<string> = []
const step = (name: string, ok: boolean) =>
  Effect.suspend(() => { ran.push(name); return ok ? Effect.succeed(name) : Effect.fail(`${name} failed`) })
const steps = [step("one", false), step("two", true), step("three", false)]
Effect.runPromiseExit(Effect.all(steps, { mode: "validate" })).then((exit) => console.log(exit._tag, "| ran:", ran))
