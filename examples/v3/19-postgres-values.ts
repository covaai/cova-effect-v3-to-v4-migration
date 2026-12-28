import { inspect } from "node:util"
import pg from "pg"

// What the client makes of the text Postgres sends for a column of each type
const read = (type: string, oid: number, sent: string) =>
  console.log(type.padEnd(12), inspect(pg.types.getTypeParser(oid)(sent)))

read("bigint", 20, "42")
read("numeric", 1700, "19.95")
read("real", 700, "0.7")
read("date", 1082, "2026-10-04")
read("time", 1083, "09:00:00")
read("timestamptz", 1184, "2026-10-04 09:00:00.123456+00")
