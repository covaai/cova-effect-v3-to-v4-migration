import { Config, Effect, Result } from "effect"

process.env.GREETING = ""
process.env.RETRIES = ""

const show = <A>(label: string, config: Config.Config<A>) =>
  Effect.map(Effect.result(config), (result) =>
    console.log(label, Result.isSuccess(result) ? JSON.stringify(result.success) : `fails: ${result.failure}`))

Effect.runPromise(Effect.all([
  show("GREETING, required:       ", Config.String("GREETING")),
  show("GREETING, with a default: ", Config.String("GREETING").pipe(Config.withDefault("hello"))),
  show("RETRIES, a whole number:  ", Config.Int("RETRIES").pipe(Config.withDefault(3)))
]))
