import { Config, ConfigProvider, Effect } from "effect"

const settings = Config.all({ host: Config.String("HOST"), key: Config.String("KEY"), port: Config.Int("PORT") })
Effect.runPromise(settings.pipe(Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown({ PORT: "80" })), Effect.flip)).then(
  (error) => console.log(String(error))
)
