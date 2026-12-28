import { Config, Effect } from "effect"

process.env.MODE = "first"
console.log("read once:         ", Effect.runSync(Config.string("MODE")))
process.env.MODE = "second"
console.log("changed, read again:", Effect.runSync(Config.string("MODE")))
