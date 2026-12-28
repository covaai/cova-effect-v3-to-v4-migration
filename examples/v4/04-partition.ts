import { Array as Arr, Result } from "effect"

// @ts-expect-error the function has to return a Result now
console.log("left as it was:       ", Arr.partition([1, 2, 3, 4, 5], (n) => n > 3))

const allow = (n: number) => n > 3 ? Result.succeed(n) : Result.fail(n)

// With a Result, and version 3's order kept by habit
const [refused, allowed] = Arr.partition([1, 2, 3, 4, 5], allow)
console.log("names in the old order:", { refused, allowed })

const [passes, fails] = Arr.partition([1, 2, 3, 4, 5], allow)
console.log("version 4's order:     ", { allowed: passes, refused: fails })
