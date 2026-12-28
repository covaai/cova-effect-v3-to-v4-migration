import { Cache, Context, Effect } from "effect"

class Language extends Context.Reference<Language>()("Language", { defaultValue: () => "English" }) {}

const program = Effect.gen(function*() {
  const texts = yield* Cache.make({
    capacity: 10,
    timeToLive: "1 minute",
    lookup: (key: string) => Effect.map(Language, (language) => `${key} in ${language}`)
  })
  console.log("the first caller reads French: ", yield* texts.get("welcome").pipe(Effect.provideService(Language, "French")))
  console.log("the second caller reads German:", yield* texts.get("welcome").pipe(Effect.provideService(Language, "German")))
})

Effect.runPromise(program)
