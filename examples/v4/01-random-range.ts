import { Array as Arr, Effect, Random } from "effect"

const seen = (draw: Effect.Effect<number>) =>
  Effect.map(Effect.all(Arr.makeBy(1000, () => draw)), (all) => Arr.dedupe(all).sort())

const program = Effect.gen(function*() {
  console.log("left as it was:       ", yield* seen(Random.nextIntBetween(0, 3)))
  console.log("with { halfOpen: true }:", yield* seen(Random.nextIntBetween(0, 3, { halfOpen: true })))
})

Effect.runPromise(program)
