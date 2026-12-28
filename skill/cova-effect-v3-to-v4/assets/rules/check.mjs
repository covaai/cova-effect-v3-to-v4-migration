#!/usr/bin/env node
// The test of the rules: node migration/rules/check.mjs
// For each rule a text before, the text after, and the places it has to list. Every rule needs a case with things that must stay.
// It also checks that a second run changes nothing and lists the same places, except for the rules that may run only once.
// At the end apply.mjs runs in a small repository in a temporary folder. KEEP=1 leaves that folder standing.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { ONCE, RULES, transform } from "./rules.mjs"

const CASES = [
  ["imports", "one import for each place", `
import { FetchHttpClient, HttpClient, type HttpClientRequest as Request } from "@effect/platform"
import { FileSystem, HttpApp, KeyValueStore } from "@effect/platform"
import { SqlClient, Model } from '@effect/sql';
import { NodeContext, NodeRuntime } from "@effect/platform-node"
import { Effect, TestClock } from "effect"
export { Rpc } from "@effect/rpc"
`, `
import { FetchHttpClient, HttpClient, type HttpClientRequest as Request } from "effect/http"
import { FileSystem } from "effect"
import { HttpEffect as HttpApp } from "effect/http"
import { KeyValueStore } from "effect/persistence"
import { SqlClient } from 'effect/sql';
import { Model } from '@effect/sql';
import { NodeServices as NodeContext, NodeRuntime } from "@effect/platform-node"
import { Effect } from "effect"
import { TestClock } from "effect/testing"
export { Rpc } from "effect/rpc"
`, ["7 Model of @effect/sql"]],

  ["imports", "a module by its path, and the package as text", `
import * as HttpClient from "@effect/platform/HttpClient"
import type * as Tool from "@effect/ai/Tool"
import * as Platform from "@effect/platform"
const later = () => import("@effect/platform/HttpBody")
vi.mock("@effect/platform", () => ({}))
// "@effect/platform/HttpClient" in a comment stays, and so do these
import { HttpClient as mine } from "./platform.js"
const text = "see @effect/platform/HttpClient"
`, `
import * as HttpClient from "effect/http/HttpClient"
import type * as Tool from "effect/ai/Tool"
import * as Platform from "@effect/platform"
const later = () => import("effect/http/HttpBody")
vi.mock("@effect/platform", () => ({}))
// "@effect/platform/HttpClient" in a comment stays, and so do these
import { HttpClient as mine } from "./platform.js"
const text = "see @effect/platform/HttpClient"
`, ["4 @effect/platform is taken in as a whole", "6 @effect/platform as text"]],

  ["services", "a class, a key, a type", `
import { Context as C, Effect } from "effect"
export class Store extends C.Tag("shop/Store")<
  Store,
  { readonly find: (id: string) => Effect.Effect<string> }
>() {
  static readonly key2 = "Context.Tag"
}
const Clock = C.GenericTag<Clock>("shop/Clock")
type Shape = C.Tag.Service<typeof Store>
const make = C.Tag
class Users extends Effect.Service<Users>()("shop/Users", { effect: Effect.succeed({}) }) {}
const other = (C: { Tag: (id: string) => unknown }) => C.Tag("mine")
`, `
import { Context as C, Effect } from "effect"
export class Store extends C.Service<
  Store,
  { readonly find: (id: string) => Effect.Effect<string> }
>()("shop/Store") {
  static readonly key2 = "Context.Tag"
}
const Clock = C.Service<Clock>("shop/Clock")
type Shape = C.Service.Shape<typeof Store>
const make = C.Tag
class Users extends Effect.Service<Users>()("shop/Users", { effect: Effect.succeed({}) }) {}
const other = (C: { Tag: (id: string) => unknown }) => C.Tag("mine")
`, ["11 Context.Tag in another form", "12 Effect.Service is Context.Service"]],

  ["either", "the module, its functions and its types", `
import { Either, Option } from "effect"
export const half = (n: number): Either.Either<number, string> => n % 2 === 0 ? Either.right(n / 2) : Either.left("odd")
export const text = Either.match(half(3), { onLeft: (why) => why, onRight: String })
export const same = (onLeft: () => string, onRight: () => string) => Either.match({ onLeft, onRight })
export const isOdd = Either.isLeft(half(3)) && Option.isNone(Either.getRight(half(3)))
export const mine = (Either: { left: number }) => Either.left
export const box = { Either: 1 }.Either
`, `
import { Result, Option } from "effect"
export const half = (n: number): Result.Result<number, string> => n % 2 === 0 ? Result.succeed(n / 2) : Result.fail("odd")
export const text = Result.match(half(3), { onFailure: (why) => why, onSuccess: String })
export const same = (onLeft: () => string, onRight: () => string) => Result.match({ onFailure: onLeft, onSuccess: onRight })
export const isOdd = Result.isFailure(half(3)) && Option.isNone(Result.getSuccess(half(3)))
export const mine = (Either: { left: number }) => Either.left
export const box = { Either: 1 }.Either
`, []],

  ["either", "a file that has a Result of its own keeps the old word", `
import { Either } from "effect"
import * as E from "effect/Either"
interface Result { readonly ok: boolean }
export const no = Either.left<Result>({ ok: false })
export const yes = E.right(1)
`, `
import { Result as Either } from "effect"
import * as E from "effect/Result"
interface Result { readonly ok: boolean }
export const no = Either.fail<Result>({ ok: false })
export const yes = E.succeed(1)
`, []],

  ["schemas", "lists, one inside the other, and records", `
import { Schema as S } from "effect"
const Size = S.Literal("s", "m", "l")
const One = S.Literal("one")
const Id = S.Union(S.String, S.Array(S.Union(S.Number, S.Null)))
const Pair = S.Tuple(
  S.String,
  S.Number, // the price
)
const Prices = S.Record({ key: S.String, value: S.Union(S.String, S.Null) })
const Same = S.Record({
  key: Id,
  value,
})
const All = S.Union(...members)
const Rest = S.Tuple([S.String], S.Number)
const Maybe = S.Literal("a", null)
const New = S.Union([S.String, S.Number])
const List = S.Union(members)
const Noted = S.Record({ key: S.String, /* cents */ value: S.Number })
const mine = { Union: (...n: number[]) => n }.Union(1, 2)
`, `
import { Schema as S } from "effect"
const Size = S.Literals(["s", "m", "l"])
const One = S.Literal("one")
const Id = S.Union([S.String, S.Array(S.Union([S.Number, S.Null]))])
const Pair = S.Tuple([
  S.String,
  S.Number, // the price
])
const Prices = S.Record(S.String, S.Union([S.String, S.Null]))
const Same = S.Record(Id, value)
const All = S.Union([...members])
const Rest = S.Tuple([S.String], S.Number)
const Maybe = S.Literal("a", null)
const New = S.Union([S.String, S.Number])
const List = S.Union(members)
const Noted = S.Record({ key: S.String, /* cents */ value: S.Number })
const mine = { Union: (...n: number[]) => n }.Union(1, 2)
`, ["13 a tuple with a rest", "14 null is Schema.Null", "16 one name", "17 Schema.Record(key, value): not in the usual form"]],

  ["names", "plain renames, and names that hide the import", `
import { Effect } from "effect"
// Effect.catchAll in a comment stays
export const a = work.pipe(Effect.catchAll(() => Effect.void), Effect.either)
export const mine = (Effect: { catchAll: number }) => Effect.catchAll
for (const Effect of [{ either: 1 }]) console.log(Effect.either)
export const b = ({ Effect }: { Effect: { either: number } }) => Effect.either
`, `
import { Effect } from "effect"
// Effect.catchAll in a comment stays
export const a = work.pipe(Effect.catch(() => Effect.void), Effect.result)
export const mine = (Effect: { catchAll: number }) => Effect.catchAll
for (const Effect of [{ either: 1 }]) console.log(Effect.either)
export const b = ({ Effect }: { Effect: { either: number } }) => Effect.either
`, []],

  ["swapped", "both halves in one go", `
import { Schema } from "effect"
import * as S from "effect/Schema"
const Order = Schema.Struct({ at: Schema.Date, seen: S.DateFromSelf, left: Schema.Option(Schema.BigInt) })
const now = Date.now()
const made = Schema.DateFromSelf.pipe(Schema.optional)
`, `
import { Schema } from "effect"
import * as S from "effect/Schema"
const Order = Schema.Struct({ at: Schema.DateFromString, seen: S.Date, left: Schema.Option(Schema.BigIntFromString) })
const now = Date.now()
const made = Schema.Date.pipe(Schema.optional)
`, ["4 Schema.Option: look up"]]
]

/** apply.mjs in a repository of its own: it may write only where git can bring everything back */
const applyRefusesUncommittedWork = () => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "effect-rules-")))
  const { GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE, ...env } = process.env
  const run = (command, ...args) => spawnSync(command, args, { cwd: folder, encoding: "utf8", env })
  const commit = () => {
    run("git", "add", "--all")
    assert.equal(run("git", "-c", "user.name=a", "-c", "user.email=a@example.com", "-c", "commit.gpgsign=false", "commit", "--quiet", "--message", "x").status, 0)
  }
  const apply = (...args) => run(process.execPath, path.join(import.meta.dirname, "apply.mjs"), ...args)
  const file = path.join(folder, "a.ts")
  const old = "import { Effect } from \"effect\"\nexport const a = Effect.catchAll\n"
  try {
    // Were this to fail inside somebody's repository, the commits below would land there
    assert.equal(run("git", "init", "--quiet").status, 0, "git init")
    fs.writeFileSync(file, old)
    commit()
    const byHand = `${old}export const byHand = 1\n`
    fs.writeFileSync(file, byHand)
    const changed = apply()
    assert.equal(changed.status, 65, changed.stdout + changed.stderr)
    assert.match(changed.stderr, /1 uncommitted/)
    assert.equal(fs.readFileSync(file, "utf8"), byHand)
    assert.match(apply("--dry").stdout, /1 of 1 files would change/)
    commit()
    fs.writeFileSync(path.join(folder, "new.ts"), old)
    assert.equal(apply().status, 65, "a file that git does not know yet")
    commit()
    const clean = apply()
    assert.equal(clean.status, 0, clean.stderr)
    assert.equal(fs.readFileSync(file, "utf8"), byHand.replace("catchAll", "catch"))
  } finally {
    if (process.env.KEEP) console.log(`kept: ${folder}`)
    else fs.rmSync(folder, { recursive: true, force: true })
  }
}

let red = 0
for (const [rule, title, before, after, wanted] of CASES) {
  try {
    const first = transform(rule, before)
    assert.equal(first.text, after)
    const lines = first.questions.map((one) => one.replace(/^file\.ts:/, ""))
    assert.equal(lines.length, wanted.length, `it lists ${JSON.stringify(lines)}`)
    for (const [at, start] of wanted.entries()) assert.ok(lines[at].replace(/\s+/, " ").startsWith(start), `"${lines[at]}" and not "${start}"`)
    if (!ONCE.has(rule)) assert.deepEqual(transform(rule, first.text), first, "a second run")
    console.log(`ok   ${rule}: ${title}`)
  } catch (error) {
    red++
    console.log(`RED  ${rule}: ${title}\n${error.message}`)
  }
}
const without = Object.keys(RULES).filter((rule) => !CASES.some(([name]) => name === rule))
for (const rule of without) console.log(`RED  ${rule}: no case here`)
console.log(`${CASES.length - red} of ${CASES.length} cases pass`)
try {
  applyRefusesUncommittedWork()
  console.log("ok   apply.mjs: refuses to write while anything is uncommitted")
} catch (error) {
  red++
  console.log(`RED  apply.mjs: refuses to write while anything is uncommitted\n${error.message}`)
}
process.exitCode = red + without.length > 0 ? 1 : 0
