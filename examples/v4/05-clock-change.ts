import { DateTime } from "effect"

const midnight = DateTime.makeZonedUnsafe(
  { year: 2026, month: 10, day: 4 },
  { timeZone: "Australia/Sydney", adjustForTimeZone: true }
)
const left = DateTime.add(midnight, { hours: 9 })
console.log("midnight plus 9 hours:", DateTime.formatIsoZoned(left))

const ported = DateTime.setParts(midnight, { hour: 9 })
console.log("hour set to 9:        ", DateTime.formatIsoZoned(ported))
