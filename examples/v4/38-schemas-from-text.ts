import { Result, Schema } from "effect"

const read = (name: string, schema: Schema.Decoder<any>, text: string) =>
  console.log(name.padEnd(22), Result.match(Schema.decodeUnknownResult(schema)(text), {
    onFailure: () => "refused",
    onSuccess: () => "read"
  }))

read("Date", Schema.Date, "2026-10-04T09:00:00.000Z")
read("DateTimeUtc", Schema.DateTimeUtc, "2026-10-04T09:00:00.000Z")
read("BigInt", Schema.BigInt, "42")
read("URL", Schema.URL, "https://effect.website")

read("DateFromString", Schema.DateFromString, "2026-10-04T09:00:00.000Z")
read("DateTimeUtcFromString", Schema.DateTimeUtcFromString, "2026-10-04T09:00:00.000Z")
read("BigIntFromString", Schema.BigIntFromString, "42")
read("URLFromString", Schema.URLFromString, "https://effect.website")
