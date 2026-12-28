#!/usr/bin/env node
// The test of the scripts beside it: node check.mjs
// Each script runs on a small made-up project in a temporary folder, once where it has to pass and once where it has to refuse.
// KEEP=1 leaves that folder standing. MIGRATION_TYPESCRIPT names a TypeScript with a JavaScript API, if none is installed here.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import { createRequire } from "node:module"
import os from "node:os"
import path from "node:path"
import { openRecording } from "./recording.mjs"

const typescript = [process.env.MIGRATION_TYPESCRIPT, "typescript", "@typescript/typescript6"].filter(Boolean).flatMap((name) => {
  try {
    const from = createRequire(import.meta.url)
    return typeof from(name).createSourceFile === "function" ? [from.resolve(name)] : []
  } catch { return [] }
})[0]
if (!typescript) {
  console.error("no TypeScript with a JavaScript API here: npm install -D @typescript/typescript6, or set MIGRATION_TYPESCRIPT to one")
  process.exit(64)
}

const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "effect-tools-")))
const write = (files) => {
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true })
    fs.writeFileSync(path.join(folder, name), text)
  }
}
/** Runs a command in the made-up project. Settings of the outside that would change what git or a recording does stay outside */
const run = (command, args, more = {}) => {
  const { RECORD, GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE, ...env } = process.env
  const { status, stdout, stderr } = spawnSync(command, args, { cwd: folder, encoding: "utf8", env: { ...env, ...more } })
  return { status, text: stdout + stderr, stdout }
}
const script = (name, ...args) => run(process.execPath, [path.join(import.meta.dirname, name), ...args])
const git = (...args) => {
  const { status, stdout, text } = run("git", ["-c", "user.name=a", "-c", "user.email=a@example.com", "-c", "commit.gpgsign=false", ...args])
  assert.equal(status, 0, text)
  return stdout.trim()
}
const has = (text, ...words) => { for (const word of words) assert.ok(text.includes(word), `"${word}" is missing in:\n${text}`) }

// Two very small Effects, and a project that uses the first
write({
  "v3/effect/dist/dts/Effect.d.ts": "export interface Effect<A> {}\nexport declare const catchAll: (f: () => void) => Effect<void>\nexport declare const catchIf: (when: () => boolean, f: () => void) => Effect<void>\n",
  "v3/effect/dist/dts/Schema.d.ts": "export declare class Date$ {}\nexport { Date$ as Date }\nexport declare const Union: (...members: Array<unknown>) => void\n",
  "v3/effect/dist/dts/Clock.d.ts": "import type * as Context from \"./Context.js\"\nexport interface Clock { now(): number }\nexport declare const Clock: Context.Tag<Clock, Clock>\n",
  "v3/effect/dist/dts/Context.d.ts": "export interface Tag<I, S> {}\nexport declare const Tag: (id: string) => () => void\n",
  "v4/effect/dist/Context.d.ts": "export interface Service<I, S> {}\nexport declare const Service: { (): (id: string) => void; (id: string): void }\n",
  "v4/effect/dist/Effect.d.ts": "export interface Effect<A> {}\ndeclare const catch_: (f: () => void) => Effect<void>\nexport { catch_ as catch }\nexport declare const catchIf: (when: () => boolean, f: () => void, orElse?: () => void) => Effect<void>\n",
  "v4/effect/dist/Schema.d.ts": "declare const Date$: number\nexport { Date$ as Date }\nexport declare const DateFromString: number\nexport declare function Union(members: Array<unknown>): void\n",
  "v4/effect/dist/Clock.d.ts": "import type * as Context from \"./Context.js\"\nexport interface Clock { (): number }\nexport declare const Clock: Context.Service<Clock, Clock>\n",
  "v3-to-v4.md": [
    "### `effect/Effect`", "- `Effect.catchAll` -> `Effect.catch`: Rename.",
    "### `effect/Schema`", "- `Schema.Date` -> `Schema.DateFromString`: Use the string codec.", "- `Schema.Union` -> `Schema.Union(members)`: Takes one list."
  ].join("\n"),
  "src/a.ts": "import { Clock, Effect, Schema } from \"effect\"\nexport const a = [Effect.catchAll, Effect.catchIf, Schema.Date, Schema.Union, Clock.Clock]\n",
  "migration/tools/own.mjs": "import { Effect } from \"effect\"\nEffect.gone\n",
  "migration/rules/apply.mjs": "import fs from \"node:fs\"\nfor (const file of fs.readdirSync(\"src\")) fs.writeFileSync(`src/${file}`, fs.readFileSync(`src/${file}`, \"utf8\").replaceAll(\"catchAll\", \"catch\"))\n",
  ".gitignore": "/v3/\n/v4/\n/out/\n/recordings/\n/migration/done.result.json\n"
})
git("init", "--quiet", "--initial-branch=main")
git("add", "--all")
git("commit", "--quiet", "--message", "version 3")

const guide = ["--guide", "v3-to-v4.md", "--typescript", typescript]
const TESTS = {
  "inventory.mjs takes the package or its node_modules, finds the swapped name, and leaves migration/ out": () => {
    for (const v4 of ["v4", "v4/effect"]) {
      const { status, text } = script("inventory.mjs", ...guide, "--v4", v4, "--out", "out/inventory.tsv")
      assert.equal(status, 0, text)
      has(text, "1 files import Effect", "5 different members")
      const rows = fs.readFileSync(path.join(folder, "out/inventory.tsv"), "utf8")
      assert.match(rows, /effect\/Schema\tDate\t.*SWAPPED/)
      assert.match(rows, /effect\/Effect\tcatchAll\t.*new name or shape/)
    }
  },
  "inventory.mjs stops at a folder that holds no version 4": () => {
    const { status, text } = script("inventory.mjs", ...guide, "--v4", "src")
    assert.equal(status, 64, text)
    has(text, "no version 4 of effect in src")
  },
  "inventory.mjs --old fails while an old name is left": () => {
    const { status, text } = script("inventory.mjs", ...guide, "--v4", "v4", "--old")
    assert.equal(status, 1, text)
    has(text, "OLD  src/a.ts:2  effect/Effect catchAll -> Effect.catch", "1 names of version 3 left")
  },
  "compare-names.mjs tells an added optional argument from another shape, and a service from its interface": () => {
    for (const [v3, v4] of [["v3", "v4"], ["v3/effect", "v4/effect"]]) {
      const { status, text } = script("compare-names.mjs", "out/inventory.tsv", "--v3", v3, "--v4", v4, "--typescript", typescript, "--out", "out/names.tsv")
      assert.equal(status, 0, text)
      const verdicts = Object.fromEntries(fs.readFileSync(path.join(folder, "out/names.tsv"), "utf8").split("\n").slice(1).filter(Boolean).map((line) => line.split("\t")).map(([verdict, , member]) => [member, verdict]))
      assert.deepEqual(verdicts, { catchAll: "same shape", catchIf: "one more, optional", Union: "other arguments", Date: "same shape", Clock: "same shape" })
    }
    assert.equal(script("compare-names.mjs", "out/inventory.tsv", "--v3", "v3", "--v4", "src", "--typescript", typescript).status, 64)
  },
  "count-errors.mjs groups, compares, and does not take a crash for a clean run": () => {
    const error = (file, line, name) => `${file}(${line},1): error TS2339: Property '${name}' does not exist on type 'X'.`
    write({
      "out/0.txt": [error("a.ts", 1, "one"), error("a.ts", 1, "one"), error("b.ts", 2, "one"), error("b.ts", 3, "two"), "exit=2"].join("\n"),
      "out/1.txt": [error("b.ts", 3, "three"), "exit=2"].join("\n"), "out/2.txt": "exit=0\n", "out/3.txt": "exit=134\n"
    })
    has(script("count-errors.mjs", "out/0.txt").text, "3 errors in 2 files (4 lines)", "2 causes")
    has(script("count-errors.mjs", "out/0.txt", "out/1.txt").text, "change: -2", "NEW, not there before: read these first: 1 causes", "gone: 2 causes")
    has(script("count-errors.mjs", "out/0.txt", "--split", "2").text, "part 1: 1 errors in 1 files", "part 2: 2 errors in 1 files")
    assert.equal(script("count-errors.mjs", "out/2.txt").status, 0)
    assert.equal(script("count-errors.mjs", "out/3.txt").status, 2)
  },
  "recording.mjs refuses what no line explains, and a line that explains nothing": () => {
    const file = path.join(folder, "recordings/orders.json")
    const play = (value, record) => {
      const before = process.env.RECORD
      if (record) process.env.RECORD = "1"
      else delete process.env.RECORD
      try {
        const answers = openRecording(file)
        answers.add("an order", value)
        answers.close()
      } finally {
        if (before === undefined) delete process.env.RECORD
        else process.env.RECORD = before
      }
    }
    assert.throws(() => play({ at: 1 }), /is missing/)
    play({ at: new Date(0), note: undefined }, true)
    play({ note: undefined, at: new Date(0) })
    assert.throws(() => play({ at: new Date(0), note: undefined }, true), /there already/)
    assert.throws(() => play({ at: "1970-01-01T00:00:00.000Z", note: undefined }), /an order\/at/)
    write({ "recordings/differences.json": JSON.stringify([{ file: "orders.json", at: "/an order/at", why: "text now" }]) })
    play({ at: "1970-01-01T00:00:00.000Z", note: undefined })
    assert.throws(() => play({ at: new Date(0), note: undefined }), /listed as a difference, and there is none/)
  },
  "recording.mjs keeps no secret, and still sees whether one was sent": () => {
    const file = path.join(folder, "recordings/sent.json")
    const play = (headers, own, record) => {
      const before = process.env.RECORD
      if (record) process.env.RECORD = "1"
      else delete process.env.RECORD
      try {
        const answers = openRecording(file, { mask: ["X-Shop-Key", "traceparent"] })
        answers.add("as an object", { headers, own })
        answers.add("as Headers", new Headers({ cookie: `a=${headers?.Authorization}`, accept: "text/plain" }))
        answers.add("as a map", new Map([["set-cookie", headers?.Authorization]]))
        const usual = ["proxy-authorization", "x-api-key", "api-key", "x-goog-api-key", "x-auth-token", "x-amz-security-token", "x-csrf-token", "x-xsrf-token"]
        answers.add("the usual names", Object.fromEntries(usual.map((name) => [name, headers?.Authorization])))
        answers.add("as pairs", [["Traceparent", headers?.Authorization], ["accept", "text/plain"]])
        answers.close()
      } finally {
        if (before === undefined) delete process.env.RECORD
        else process.env.RECORD = before
      }
    }
    play({ Authorization: "secret one" }, { "x-shop-key": "secret two" }, true)
    const text = fs.readFileSync(file, "utf8")
    assert.ok(!text.includes("secret"), text)
    has(text, "Authorization", "x-shop-key", "cookie", "text/plain")
    play({ Authorization: "secret three" }, { "x-shop-key": "secret four" })
    assert.throws(() => play({ Authorization: "secret one" }, {}), /as an object\/own\/x-shop-key/)
  },
  "done.mjs refuses a settings file that its result would be written over": () => {
    write({ "migration/done.JSON5": "{ \"checks\": [{ \"name\": \"a\", \"run\": \"exit 0\", \"seenRed\": \"once\" }] }" })
    const before = fs.readFileSync(path.join(folder, "migration/done.JSON5"), "utf8")
    const { status, text } = script("done.mjs", "migration/done.JSON5")
    assert.equal(fs.readFileSync(path.join(folder, "migration/done.JSON5"), "utf8"), before)
    assert.equal(status, 64, text)
    has(text, "must end in .json")
  },
  "done.mjs is done only when every check has passed and was once seen to fail": () => {
    const checks = (...list) => {
      write({ "migration/done.json": JSON.stringify({ checks: list }) })
      git("add", "--all")
      git("commit", "--quiet", "--allow-empty", "--message", "what done means")
      return script("done.mjs")
    }
    const good = { name: "good", run: "exit 0", seenRed: "once" }
    const done = checks(good)
    assert.equal(done.status, 0, done.text)
    has(done.text, "VERIFIED      good", "DONE")
    for (const [one, verdict] of [[{ name: "bad", run: "exit 3", seenRed: "once" }, "NOT VERIFIED  bad: ended with 3"], [{ name: "new", run: "exit 0" }, "INCONCLUSIVE  new"], [{ name: "none", run: null }, "INCONCLUSIVE  none"]]) {
      const { status, text } = checks(good, one)
      assert.equal(status, 1, text)
      has(text, verdict, "not done")
    }
  },
  "in-v4-form.sh makes one commit with what main changed, in version 4's words, and touches no branch": () => {
    const old = git("rev-parse", "HEAD")
    write({ "src/b.ts": "Effect.catchAll\n" })
    git("add", "--all")
    git("commit", "--quiet", "--message", "main goes on")
    const change = run("sh", [path.join(import.meta.dirname, "in-v4-form.sh"), old, "main", `${process.execPath} ${path.join(folder, "migration/rules/apply.mjs")}`])
    assert.equal(change.status, 0, change.text)
    const commit = change.stdout.trim().split("\n").at(-1)
    assert.equal(git("diff", "--name-only", `${commit}^`, commit), "src/b.ts")
    assert.equal(git("show", `${commit}:src/b.ts`), "Effect.catch")
    assert.equal(git("show", "main:src/b.ts"), "Effect.catchAll")
    if (!process.env.KEEP) assert.equal(git("worktree", "list").split("\n").length, 1, "its scratch checkouts are gone")
  }
}

let red = 0
for (const [name, test] of Object.entries(TESTS)) {
  try {
    test()
    console.log(`ok   ${name}`)
  } catch (error) {
    red++
    console.log(`RED  ${name}\n${error.message}`)
  }
}
if (process.env.KEEP) console.log(`kept: ${folder}`)
else fs.rmSync(folder, { recursive: true, force: true })
console.log(`${Object.keys(TESTS).length - red} of ${Object.keys(TESTS).length} pass`)
process.exitCode = red > 0 ? 1 : 0
