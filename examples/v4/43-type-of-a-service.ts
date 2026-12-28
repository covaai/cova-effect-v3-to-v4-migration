import { Context, Effect } from "effect"

class Rooms extends Context.Service<Rooms>()("Rooms", {
  make: Effect.succeed({ nameOf: (id: number) => `room ${id}` })
}) {}

type IsAny<T> = 0 extends 1 & T ? true : false

// It has become any, so a wrong name passes
const isAny: IsAny<InstanceType<typeof Rooms>> = true
const wrong = (rooms: InstanceType<typeof Rooms>) => rooms.nameFor(7)

const isStillAny: IsAny<Rooms["Service"]> = false
// @ts-expect-error there is no nameFor
const refused = (rooms: Rooms["Service"]) => rooms.nameFor(7)

console.log("InstanceType<typeof Rooms> is any:", isAny)
console.log("Rooms[\"Service\"] is any:         ", isStillAny)
