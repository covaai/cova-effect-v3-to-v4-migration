import { DateTime } from "effect"

// Sydney's clocks go forward on 4 October 2026, at 2:00 in the morning
const midnight = DateTime.unsafeMakeZoned(
  { year: 2026, month: 10, day: 4 },
  { timeZone: "Australia/Sydney", adjustForTimeZone: true }
)
const opens = DateTime.add(midnight, { hours: 9 })
console.log("midnight plus 9 hours:", DateTime.formatIsoZoned(opens))
