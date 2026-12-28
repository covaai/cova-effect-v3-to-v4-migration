import { Context, DateTime, Effect, FileSystem,
  Layer, Schema } from "effect"

class Book extends Schema.Class<Book>("Book")({
  title: Schema.String,
  state: Schema.Literals(["in", "out"])
}) {}
const BookFile = Schema.fromJsonString(Book)

class Library extends Context.Service<Library>()(
  "Library", {
  make: Effect.gen(function*() {
    const files = yield* FileSystem.FileSystem
    const find = (id: string) =>
      files.readFileString(`books/${id}.json`).pipe(
        Effect.flatMap(Schema.decodeEffect(BookFile)),
        Effect.catch(() => Effect.succeed("none"))
      )
    // the library opens at nine
    const opens = (midnight: DateTime.Zoned) =>
      DateTime.setParts(midnight, { hour: 9 })
    return { find, opens }
  })
}) {
  static readonly layer = Layer.effect(this, this.make)
}

// One file is there, and Sydney's clocks go forward on this day
const files = FileSystem.layerNoop({
  readFileString: (path) => path === "books/7.json"
    ? Effect.succeed(`{"title":"Blue Water","state":"in"}`)
    : Effect.die("no such file")
})
const midnight = DateTime.makeZonedUnsafe(
  { year: 2026, month: 10, day: 4 },
  { timeZone: "Australia/Sydney", adjustForTimeZone: true }
)
const program = Effect.gen(function*() {
  const library = yield* Library
  console.log("book 7:", JSON.stringify(yield* library.find("7")))
  console.log("opens: ", DateTime.formatIsoZoned(library.opens(midnight)))
  // The old line, left as it was
  console.log("added: ", DateTime.formatIsoZoned(DateTime.add(midnight, { hours: 9 })))
})
Effect.runPromise(program.pipe(Effect.provide(Library.layer), Effect.provide(files)))
