import { JSONSchema, Schema } from "effect"

const Code = Schema.String.pipe(Schema.pattern(/^[A-Z]{3}$/))
console.log(JSON.stringify(JSONSchema.make(Code)))
