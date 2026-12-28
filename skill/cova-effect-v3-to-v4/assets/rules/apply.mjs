#!/usr/bin/env node
// Runs the codemods over the folder it is started in: every script file that git lists there, except those in migration/.
//
//   node migration/rules/apply.mjs                   every rule that can run again, in the order of rules.mjs
//   node migration/rules/apply.mjs --rule either     one of them, for a commit of its own
//   node migration/rules/apply.mjs --rule swapped    a once-only rule has to be named. Never run it twice over the same files
//   node migration/rules/apply.mjs --from-3          every rule, the once-only ones too: only for text that is all version 3 (phases 8, 10)
//     --dry                                          says what it would change, and writes nothing
//
// It writes only on a tree with nothing uncommitted. So a run can be taken back with git checkout -- . and nobody's work goes with it.
// "read" lines are places that need a person. A file that a rule can't change stays as it was, is listed, and makes the exit code 1.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import { ONCE, RULES, transform } from "./rules.mjs"

const args = process.argv.slice(2)
const at = args.indexOf("--rule")
const one = at === -1 ? undefined : args.splice(at, 2)[1]
const [dry, from3] = ["--dry", "--from-3"].map((name) => args.includes(name))
if (args.some((arg) => !["--dry", "--from-3"].includes(arg)) || (at !== -1 && !Object.hasOwn(RULES, one ?? ""))) {
  console.error(`use: node apply.mjs [--rule ${Object.keys(RULES).join("|")}] [--from-3] [--dry]`)
  process.exit(64)
}
const uncommitted = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8", maxBuffer: 1 << 30 }).split("\n").filter(Boolean)
if (!dry && uncommitted.length > 0) {
  console.error(`${uncommitted.length} uncommitted files, the first: ${uncommitted[0].slice(3)}\nCommit first, so that this run can be taken back alone. --dry works as it is`)
  process.exit(65)
}
const rules = one ? [one] : Object.keys(RULES).filter((rule) => from3 || !ONCE.has(rule))

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 1 << 30 }).split("\0")
  .filter((file) => /\.[cm]?[jt]sx?$/.test(file) && !/\.d\.[cm]?ts$/.test(file) && !file.startsWith("migration/") && fs.existsSync(file))

const changed = new Map(rules.map((rule) => [rule, 0]))
const [questions, failed] = [[], []]
let written = 0
for (const file of files) {
  const before = fs.readFileSync(file, "utf8")
  let text = before
  const mine = []
  try {
    for (const rule of rules) {
      const result = transform(rule, text, file)
      if (result.text !== text) mine.push(rule)
      text = result.text
      questions.push(...result.questions)
    }
  } catch (error) {
    failed.push(error.message)
    continue
  }
  for (const rule of mine) changed.set(rule, changed.get(rule) + 1)
  if (text === before) continue
  written++
  if (!dry) fs.writeFileSync(file, text)
}
for (const question of questions) console.log(`read    ${question}`)
for (const message of failed) console.log(`FAILED  ${message}`)
for (const [rule, count] of changed) console.log(`${rule}: ${count} files`)
console.log(`${written} of ${files.length} files ${dry ? "would change" : "changed"}, ${questions.length} places to read${failed.length > 0 ? `, ${failed.length} left as they were` : ""}`)
process.exitCode = failed.length > 0 ? 1 : 0
