import { Array as Arr, Effect, Option, Stream } from "effect"

const evenDoubled = (n: number) => n % 2 === 0 ? Option.some(n * 2) : Option.none()

console.log("array: ", Arr.filterMap([1, 2, 3, 4], evenDoubled))
Effect.runPromise(Stream.runCollect(Stream.filterMap(Stream.make(1, 2, 3, 4), evenDoubled))).then(
  (chunk) => console.log("stream:", Array.from(chunk))
)
