import { Config, ConfigProvider, Effect } from "effect"

process.env.MODE = "first"
console.log("read once:           ", Effect.runSync(Config.String("MODE")))
process.env.MODE = "second"
console.log("changed, read again: ", Effect.runSync(Config.String("MODE")))
console.log("from its own provider:", Effect.runSync(
  Config.String("MODE").pipe(Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown({ MODE: "second" })))
))
