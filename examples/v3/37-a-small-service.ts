import { FileSystem } from "@effect/platform"
import { DateTime, Effect, Schema } from "effect"

class Book extends Schema.Class<Book>("Book")({
  title: Schema.String,
  state: Schema.Literal("in", "out")
}) {}
const BookFile = Schema.parseJson(Book)

class Library extends Effect.Service<Library>()(
  "Library", {
  effect: Effect.gen(function*() {
    const files = yield* FileSystem.FileSystem
    const find = (id: string) =>
      files.readFileString(`books/${id}.json`).pipe(
        Effect.flatMap(Schema.decode(BookFile)),
        Effect.catchAll(() => Effect.succeed("none"))
      )
    // the library opens at nine
    const opens = (midnight: DateTime.Zoned) =>
      DateTime.add(midnight, { hours: 9 })
    return { find, opens }
  })
}) {}

// One file is there, and Sydney's clocks go forward on this day
const files = FileSystem.layerNoop({
  readFileString: (path) => path === "books/7.json"
    ? Effect.succeed(`{"title":"Blue Water","state":"in"}`)
    : Effect.die("no such file")
})
const midnight = DateTime.unsafeMakeZoned(
  { year: 2026, month: 10, day: 4 },
  { timeZone: "Australia/Sydney", adjustForTimeZone: true }
)
const program = Effect.gen(function*() {
  const library = yield* Library
  console.log("book 7:", JSON.stringify(yield* library.find("7")))
  console.log("opens: ", DateTime.formatIsoZoned(library.opens(midnight)))
})
Effect.runPromise(program.pipe(Effect.provide(Library.Default), Effect.provide(files)))
