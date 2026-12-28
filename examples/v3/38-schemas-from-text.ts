import { Either, Schema } from "effect"

const read = (name: string, schema: Schema.Schema<any, any>, text: string) =>
  console.log(name.padEnd(12), Either.match(Schema.decodeUnknownEither(schema)(text), {
    onLeft: () => "refused",
    onRight: () => "read"
  }))

read("Date", Schema.Date, "2026-10-04T09:00:00.000Z")
read("DateTimeUtc", Schema.DateTimeUtc, "2026-10-04T09:00:00.000Z")
read("BigInt", Schema.BigInt, "42")
read("URL", Schema.URL, "https://effect.website")
