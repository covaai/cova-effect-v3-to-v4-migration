// Records what the code answers on version 3, and compares version 4's answers with it. For your tests, or a script of its own:
//
//   import { openRecording } from "./recordings/recording.mjs"
//   const answers = openRecording("test/recordings/orders.json")
//   answers.add("an order that is not there", await call("/orders/9"))
//   answers.close()   // throws when an answer differs and test/recordings/differences.json does not say why
//
// It stays when the move is over, so keep it and recording.d.mts beside the recordings, near your tests, and not in migration/.
//
// Run it once with RECORD=1 on version 3, commit the file, and never write it again to make a run pass. It does not use Effect:
// a check that moves together with the code it checks proves little. Key order does not count; undefined, dates, bigints, bytes,
// NaN and Map or Set are written so that they can be told from text and from nothing.
//
// The file goes into git, so no secret may be in it. The values under the names in SIGN_IN are never written, in headers or anywhere
// else, only that there was one. Give your own names, and headers that are random:
//   openRecording("test/recordings/sent.json", { mask: ["x-shop-key", "traceparent", "b3"] })
// It does not look inside text, such as an address or a body that is already JSON. What is secret there, take out yourself.
//
// differences.json is the list of what may differ, and it is short: { "file": "orders.json", "at": "/an order/body/_tag", "why": "..." }
// "at" covers everything beneath it.
import fs from "node:fs"
import path from "node:path"

const SIGN_IN = [
  "authorization", "proxy-authorization", "cookie", "set-cookie", "x-api-key", "api-key", "x-goog-api-key",
  "x-auth-token", "x-amz-security-token", "x-csrf-token", "x-xsrf-token"
]

const plain = (value, masked) => {
  const isMasked = (name, inside) => typeof name === "string" && masked.has(name.toLowerCase()) && inside !== undefined && inside !== null
  if (value === undefined) return { $: "undefined" }
  if (typeof value === "bigint") return { $: "bigint", is: String(value) }
  if (typeof value === "number" && !Number.isFinite(value)) return { $: "number", is: String(value) }
  if (typeof value === "function" || typeof value === "symbol") return { $: typeof value }
  if (value === null || typeof value !== "object") return value
  if (value instanceof Date) return { $: "date", is: Number.isNaN(value.getTime()) ? "invalid" : value.toISOString() }
  if (value instanceof Uint8Array) return { $: "bytes", is: Buffer.from(value).toString("base64") }
  if (value instanceof Map) return { $: "map", is: plain([...value], masked) }
  if (value instanceof Set) return { $: "set", is: plain([...value], masked) }
  // Headers have no keys of their own: without this line they would be written as nothing
  if (value instanceof Headers) return plain(Object.fromEntries(value), masked)
  if (Array.isArray(value)) return value.length === 2 && isMasked(...value) ? [value[0], "(masked)"] : value.map((one) => plain(one, masked))
  // An Error keeps its message where Object.keys does not see it
  const keys = [...new Set([...Object.keys(value), ...(value instanceof Error ? ["name", "message"] : [])])].sort()
  return Object.fromEntries(keys.map((key) => [key, isMasked(key, value[key]) ? "(masked)" : plain(value[key], masked)]))
}

const step = (key) => `/${String(key).replaceAll("~", "~0").replaceAll("/", "~1")}`

/** Every place where two plain values differ, as "/orders/0/total: 5 became \"5\"". */
const compare = (was, is, at = "") => {
  if (Object.is(was, is)) return []
  const both = was !== null && is !== null && typeof was === "object" && typeof is === "object" && Array.isArray(was) === Array.isArray(is)
  if (!both || was.$ !== is.$) return [{ at, was: JSON.stringify(was) ?? "nothing", is: JSON.stringify(is) ?? "nothing" }]
  return [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap((key) => compare(was[key], is[key], at + step(key)))
}

export const openRecording = (file, { mask = [] } = {}) => {
  const answers = {}
  const masked = new Set([...SIGN_IN, ...mask].map((name) => name.toLowerCase()))
  return {
    add: (name, value) => {
      if (name in answers) throw new Error(`"${name}" is recorded twice in ${file}`)
      answers[name] = plain(value, masked)
    },
    close: () => {
      if (process.env.RECORD === "1") {
        if (fs.existsSync(file)) throw new Error(`${file} is there already. Delete it yourself if it is to be recorded again, and on version 3.`)
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.writeFileSync(file, `${JSON.stringify(answers, null, 2)}\n`)
        return
      }
      if (!fs.existsSync(file)) throw new Error(`${file} is missing: a comparison with nothing is no comparison`)
      const listFile = path.join(path.dirname(file), "differences.json")
      const list = (fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, "utf8")) : []).filter((one) => one.file === path.basename(file))
      const covers = (one, at) => at === one.at || at.startsWith(`${one.at}/`)
      const found = compare(JSON.parse(fs.readFileSync(file, "utf8")), answers)
      const unlisted = found.filter(({ at }) => !list.some((one) => one.why && covers(one, at)))
      const stale = list.filter((one) => !found.some(({ at }) => covers(one, at)))
      const lines = [
        ...unlisted.map(({ at, was, is }) => `${at}: ${was} became ${is}`),
        ...stale.map((one) => `${one.at}: listed as a difference, and there is none (any more)`)
      ]
      if (lines.length > 0) throw new Error(`${file}: ${lines.length} to look at\n  ${lines.join("\n  ")}`)
    }
  }
}
