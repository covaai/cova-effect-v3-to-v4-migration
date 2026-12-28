import { Effect as Effect4 } from "effect"
import { Effect as Effect3 } from "effect-v3" // the npm alias "effect-v3": "npm:effect@3.22.6"

const show = async (label: string, run: () => Promise<unknown>) => {
  try {
    console.log(label, "gives", await run())
  } catch (error) {
    console.log(label, "fails:", String(error).split("\n")[0])
  }
}
const from3 = Effect3.succeed("a value")
const from4 = Effect4.succeed("a value")

await show("version 4 running a version 3 effect", () => Effect4.runPromise(from3 as never))
await show("version 3 running a version 4 effect", () => Effect3.runPromise(from4 as never))
await show("a plain promise between the two     ", () => Effect4.runPromise(Effect4.promise(() => Effect3.runPromise(from3))))
