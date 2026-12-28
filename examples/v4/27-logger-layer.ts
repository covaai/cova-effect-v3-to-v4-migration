import { Effect, Logger, Tracer } from "effect"

const mine = Logger.make(({ message }) => console.log("my logger:", String(message)))
const count = async (label: string, loggers: ReadonlyArray<Logger.Logger<unknown, unknown>>) => {
  let events = 0
  const tracer = Tracer.make({
    span: (options) => {
      const span = new Tracer.NativeSpan(options)
      const event = span.event.bind(span)
      span.event = (...args) => { events++; event(...args) }
      return span
    }
  })
  const program = Effect.log("saved").pipe(Effect.withSpan("save"), Effect.withTracer(tracer))
  await Effect.runPromise(program.pipe(Effect.provide(Logger.layer(loggers))))
  console.log(label, events)
}
await count("Logger.layer([mine]), lines on the span:              ", [mine])
await count("Logger.layer([mine, tracerLogger]), lines on the span:", [mine, Logger.tracerLogger])
