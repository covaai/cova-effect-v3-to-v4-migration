import { Cache, Context, Effect } from "effect"

const Language = Context.Reference("Language", { defaultValue: () => "English" })

const lookup = (key: string) => Effect.map(Language, (language) => `${key} in ${language}`)

const ask = (label: string, get: Effect.Effect<string>, getSecond = get) =>
  Effect.gen(function*() {
    console.log(label)
    console.log("  the first caller reads French: ", yield* get.pipe(Effect.provideService(Language, "French")))
    console.log("  the second caller reads German:", yield* getSecond.pipe(Effect.provideService(Language, "German")))
  })

const options = { capacity: 10, timeToLive: "1 minute" } as const

const program = Effect.gen(function*() {
  const leftAsItWas = yield* Cache.make({ ...options, lookup })
  yield* ask("left as it was", Cache.get(leftAsItWas, "welcome"))

  const setInTheLookup = yield* Cache.make({
    ...options,
    lookup: (key: string) => Effect.provideService(lookup(key), Language, "English")
  })
  yield* ask("the lookup sets the language", Cache.get(setInTheLookup, "welcome"))

  const languageInTheKey = yield* Cache.make({
    ...options,
    lookup: (key: string) => {
      const [language, name] = key.split("/")
      return Effect.provideService(lookup(name), Language, language)
    }
  })
  yield* ask("the language is part of the key", Cache.get(languageInTheKey, "French/welcome"), Cache.get(languageInTheKey, "German/welcome"))
})

Effect.runPromise(program)
