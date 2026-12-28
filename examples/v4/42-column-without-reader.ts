import { PgTypes } from "@effect/sql-pg"
import { Result } from "effect"

const show = (label: string, bytes: Uint8Array, oid: number) => {
  const read = PgTypes.decode(bytes, oid, 1)
  console.log(label, Result.isSuccess(read) ? read.success : `fails: ${read.failure.message.split(":")[0]}`)
}
// The same value in the binary form that version 4 asks for: one word, "one", at position 1
show("tsvector:         ", new Uint8Array([0, 0, 0, 1, 111, 110, 101, 0, 0, 1, 0, 1]), 3614)
// select to_tsvector('one')::text
show("cast to text first:", new TextEncoder().encode("'one':1"), PgTypes.OID.text)
