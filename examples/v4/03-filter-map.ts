import { Array as Arr, Effect, Filter, Option, Result, Stream } from "effect"

const evenDoubled = (n: number) => n % 2 === 0 ? Option.some(n * 2) : Option.none()
const evenDoubledResult = (n: number) => n % 2 === 0 ? Result.succeed(n * 2) : Result.failVoid

const numbers = [1, 2, 3, 4]

// @ts-expect-error version 4 takes a function that returns a Result
console.log("array, left as it was: ", Arr.filterMap(numbers, evenDoubled))
console.log("array, Result:         ", Arr.filterMap(numbers, evenDoubledResult))

Effect.runPromise(Effect.gen(function*() {
  // @ts-expect-error version 4 takes a Filter
  console.log("stream, left as it was:", yield* Stream.runCollect(Stream.filterMap(Stream.fromIterable(numbers), evenDoubled)))
  console.log("stream, Filter:        ", yield* Stream.runCollect(Stream.filterMap(Stream.fromIterable(numbers), Filter.fromPredicateOption(evenDoubled))))
}))
