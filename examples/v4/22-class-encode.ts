import { Result, Schema } from "effect"

class Invoice extends Schema.Class<Invoice>("Invoice")({ total: Schema.Number }) {}
const plain = { total: 12 } as Invoice
const show = (label: string, value: Invoice) => {
  const result = Schema.encodeUnknownResult(Invoice)(value)
  console.log(label, Result.isSuccess(result) ? result.success : `refused: ${result.failure.message}`)
}
show("a plain object:", plain)
show("an instance:   ", new Invoice({ total: 12 }))
