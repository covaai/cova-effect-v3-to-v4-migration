import { Array as Arr, Effect, Random } from "effect"

const draws = Effect.replicateEffect(Random.nextIntBetween(0, 3), 1000)

Effect.runPromise(draws).then((all) => {
  console.log("nextIntBetween(0, 3) gave:", Arr.dedupe(all).sort())
})
