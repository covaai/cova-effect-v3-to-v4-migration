import { Schema } from "effect"

const show = (code: Schema.Codec<string>) => JSON.stringify(Schema.toJsonSchemaDocument(code).schema)

console.log("/^[A-Z]{3}$/: ", show(Schema.String.check(Schema.isPattern(/^[A-Z]{3}$/))))
console.log("/^[A-Z]{3}$/u:", show(Schema.String.check(Schema.isPattern(/^[A-Z]{3}$/u))))
