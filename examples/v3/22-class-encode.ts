import { Schema } from "effect"

class Invoice extends Schema.Class<Invoice>("Invoice")({ total: Schema.Number }) {}
const plain = { total: 12 } as Invoice
console.log("a plain object:", Schema.encodeSync(Invoice)(plain))
