import { Config, ConfigProvider, Effect } from "effect"

const settings = Config.all({ host: Config.string("HOST"), key: Config.string("KEY"), port: Config.integer("PORT") })
Effect.runPromise(settings.pipe(Effect.withConfigProvider(ConfigProvider.fromMap(new Map([["PORT", "80"]]))), Effect.flip)).then(
  (error) => console.log(String(error))
)
