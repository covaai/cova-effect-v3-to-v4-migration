import { Config, Effect, Either } from "effect"

process.env.GREETING = ""
process.env.RETRIES = ""

const show = <A>(label: string, config: Config.Config<A>) =>
  Effect.map(Effect.either(config), (result) =>
    console.log(label, Either.isRight(result) ? JSON.stringify(result.right) : `fails: ${result.left}`))

Effect.runPromise(Effect.all([
  show("GREETING, required:       ", Config.string("GREETING")),
  show("GREETING, with a default: ", Config.string("GREETING").pipe(Config.withDefault("hello"))),
  show("RETRIES, a whole number:  ", Config.integer("RETRIES").pipe(Config.withDefault(3)))
]))
