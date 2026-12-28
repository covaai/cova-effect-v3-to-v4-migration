// Three checks: the change is the one written down, a second run changes nothing, and the places to read are listed.
import assert from "node:assert/strict"
import fs from "node:fs"
import { transform } from "./codemod.mjs"

const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8")

const first = transform(read("before.txt"), "before.txt")
assert.equal(first.text, read("after.txt"))
console.log("before becomes after")

const second = transform(first.text, "after.txt")
assert.equal(second.text, first.text)
console.log("a second run changes nothing")

assert.deepEqual(first.questions, [
  "before.txt:9 should this end with its parent (forkChild), or go on (forkIn, forkDetach)?",
  "before.txt:13 nextIntBetween is not called with two arguments here",
  "before.txt:15 a time of day (setParts), or hours that really pass (add)?"
])
console.log("the places to read are listed")
