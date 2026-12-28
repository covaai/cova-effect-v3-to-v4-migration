import { Schema } from "effect"

const madeFromAHash = "5d41402a-bc4b-0a76-7971-9d911017c592"
console.log(madeFromAHash)
console.log("isUUID accepts it:", Schema.is(Schema.String.check(Schema.isUUID()))(madeFromAHash))
console.log("isGUID accepts it:", Schema.is(Schema.String.check(Schema.isGUID()))(madeFromAHash))
