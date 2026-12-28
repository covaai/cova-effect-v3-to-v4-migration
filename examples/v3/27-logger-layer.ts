import { Effect, Logger, Tracer } from "effect"

// How many log lines reach the span they were written in, once a logger of our own is installed
const mine = Logger.make(({ message }) => console.log("my logger:", String(message)))
let events = 0
const tracer = Tracer.make({
  span: (name, parent, context, links, startTime, kind) => ({
    _tag: "Span", name, spanId: "s", traceId: "t", parent, context, links, kind, sampled: true,
    attributes: new Map(), status: { _tag: "Started", startTime },
    end: () => {}, attribute: () => {}, addLinks: () => {}, event: () => { events++ }
  }),
  context: (f) => f()
})
const program = Effect.log("saved").pipe(Effect.withSpan("save"), Effect.withTracer(tracer))
await Effect.runPromise(program.pipe(Effect.provide(Logger.replace(Logger.defaultLogger, mine))))
console.log("lines on the span:", events)
