import { Effect } from "effect"

class Rooms extends Effect.Service<Rooms>()("Rooms", {
  succeed: { nameOf: (id: number) => `room ${id}` }
}) {}

type IsAny<T> = 0 extends 1 & T ? true : false

// The type checker knows what is in it. A wrong name is refused
const isAny: IsAny<InstanceType<typeof Rooms>> = false
// @ts-expect-error there is no nameFor
const wrong = (rooms: InstanceType<typeof Rooms>) => rooms.nameFor(7)

console.log("InstanceType<typeof Rooms> is any:", isAny)
