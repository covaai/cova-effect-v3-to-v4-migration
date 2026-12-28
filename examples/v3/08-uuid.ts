import { Schema } from "effect"

// An id with the right shape, but no version digit: a hash cut into five parts
const madeFromAHash = "5d41402a-bc4b-0a76-7971-9d911017c592"
console.log(madeFromAHash, "accepted:", Schema.is(Schema.UUID)(madeFromAHash))
