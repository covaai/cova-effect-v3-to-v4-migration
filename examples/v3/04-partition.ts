import { Array as Arr } from "effect"

const [refused, allowed] = Arr.partition([1, 2, 3, 4, 5], (n) => n > 3)
console.log({ refused, allowed })
