import { Array as Arr, Equal, HashSet } from "effect"

const rooms = [{ name: "blue" }, { name: "blue" }]
console.log("Equal.equals:        ", Equal.equals(rooms[0], rooms[1]))
console.log("left by Array.dedupe:", Arr.dedupe(rooms).length)
console.log("held by a HashSet:   ", HashSet.size(HashSet.fromIterable(rooms)))

console.log("left when compared by reference:", Arr.dedupeWith(rooms, (a, b) => a === b).length)
