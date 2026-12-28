import { PgTypes } from "@effect/sql-pg"
import { Result } from "effect"
import { inspect } from "node:util"

// Version 4's client asks Postgres for the binary form, so the bytes are made first
const read = (type: string, oid: number, value: unknown) => {
  const bytes = Result.getOrThrow(PgTypes.encode(value, oid))
  console.log(type.padEnd(12), inspect(Result.getOrThrow(PgTypes.decode(bytes, oid, 1))))
}

read("bigint", PgTypes.OID.int8, 42n)
read("numeric", PgTypes.OID.numeric, "19.95")
read("real", PgTypes.OID.float4, 0.7)
read("date", PgTypes.OID.date, "2026-10-04")
read("time", PgTypes.OID.time, 9n * 3600n * 1_000_000n)
read("timestamptz", PgTypes.OID.timestamptz, new Date("2026-10-04T09:00:00.123Z"))
