#!/usr/bin/env node
// Says whether the move is done, by running what you decided "done" means. Write migration/done.json in phase 2:
//
//   { "checks": [
//     { "name": "types", "run": "npx tsc --noEmit", "seenRed": "28 Dec: a wrong argument in a.ts" },
//     { "name": "old clients", "run": null } ] }
//
//   node done.mjs [migration/done.json] [--only types]
//
// VERIFIED       the command ended with 0, on a commit with nothing uncommitted
// NOT VERIFIED   it ended with something else
// INCONCLUSIVE   there is no command yet, or nobody has seen the check fail: a check that cannot fail proves nothing
// Exit 0 only when every line is VERIFIED. The result is written beside the settings file, with the commit it speaks of.
import { execSync, spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const args = process.argv.slice(2)
const at = args.indexOf("--only")
const only = at === -1 ? undefined : args.splice(at, 2)[1]
const settings = path.resolve(args[0] ?? "migration/done.json")
if (!settings.endsWith(".json")) {
  // The result goes beside it under another ending, and would be written over this file
  console.error(`the settings file must end in .json: ${settings}`)
  process.exit(64)
}
const record = settings.replace(/\.json$/, ".result.json")
const { checks } = JSON.parse(fs.readFileSync(settings, "utf8"))
const wanted = checks.filter((check) => only === undefined || check.name === only)
if (wanted.length === 0) throw new Error(`no check ${only ? `named "${only}"` : ""} in ${settings}`)

const git = (command) => execSync(`git ${command}`, { encoding: "utf8" }).trim()
const uncommitted = () => git("status --porcelain").split("\n").filter((line) => line && !line.endsWith(path.basename(record)))
const commit = git("rev-parse --short HEAD")

const results = wanted.map((check) => {
  if (!check.run) return { ...check, verdict: "INCONCLUSIVE", why: "no command yet" }
  const dirty = uncommitted()
  if (dirty.length > 0) return { ...check, verdict: "INCONCLUSIVE", why: `${dirty.length} uncommitted files, so this is no commit's result` }
  const started = Date.now()
  const { status, signal } = spawnSync(check.run, { shell: true, stdio: ["ignore", 2, 2] })
  const seconds = Math.round((Date.now() - started) / 1000)
  if (status !== 0) return { ...check, verdict: "NOT VERIFIED", why: `ended with ${status ?? signal}`, seconds }
  if (!check.seenRed) return { ...check, verdict: "INCONCLUSIVE", why: "green, but nobody has seen it fail (seenRed is empty)", seconds }
  if (uncommitted().length > 0) return { ...check, verdict: "INCONCLUSIVE", why: "the check changed files of the tree", seconds }
  return { ...check, verdict: "VERIFIED", why: `${seconds} s`, seconds }
})

console.log(`at commit ${commit}`)
for (const { name, verdict, why } of results) console.log(`${verdict.padEnd(13)} ${name}: ${why}`)
fs.writeFileSync(record, `${JSON.stringify({ commit, at: new Date().toISOString(), only: only ?? null, results }, null, 2)}\n`)
const done = only === undefined && results.every((result) => result.verdict === "VERIFIED")
console.log(done ? "DONE" : "not done")
process.exitCode = done ? 0 : 1
