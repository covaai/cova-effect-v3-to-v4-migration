#!/usr/bin/env node
// Counts a type checker's output by cause, compares two outputs, and cuts what is left into parts that share no file.
//
//   npx tsc --noEmit > counts/00.txt; echo "exit=$?" >> counts/00.txt
//   node count-errors.mjs counts/00.txt                 the errors, grouped by cause, the biggest first
//   node count-errors.mjs counts/00.txt counts/01.txt   what a change did: causes that went, fell, rose, and causes that are new
//   node count-errors.mjs counts/00.txt --split 4       the files in 4 parts of about the same number of errors
//   --top 20      how many causes to print (default 15)
//   --under src/  only the files whose path starts so
//
// Needs Node and nothing else. Reads the output of tsc and of programs that print like it, plain or --pretty. One file may hold
// the output of several programs, each followed by its exit= line. Exit 2 when the numbers cannot be trusted.
import fs from "node:fs"

const args = process.argv.slice(2)
const option = (name, fallback) => {
  const at = args.indexOf(name)
  return at === -1 ? fallback : args.splice(at, 2)[1]
}
const top = Number(option("--top", 15))
const parts = Number(option("--split", 0))
const under = option("--under", "")
if (args.length === 0 || args.length > 2) {
  console.error("use: node count-errors.mjs <output> [<later output>] [--top 15] [--split 4] [--under src/]")
  process.exit(64)
}

// src/a.ts(3,7): error TS2339: ...    src/a.ts:3:7 - error TS2339: ...    error TS5083: ...
const LINE = /^(?:(.+?)(?:\((\d+),(\d+)\)|:(\d+):(\d+))(?:: | - ))?error\s+(?:TS)?([\w()/-]+):\s*(.*)$/

// "'order' is of type 'unknown'": a type was lost further up, and the name of the variable says nothing about the cause
const FOLLOWS = new Set(["18046", "7006", "7031"])

/** The words that name the cause: long paths and whole object types are cut, so that one cause is one group. */
const causeOf = (code, message) =>
  (FOLLOWS.has(code) ? message.replace(/'[^']*'/, "...").concat("  (follows from another error)") : message)
    .replace(/import\("[^"]*?\/((?:@effect\/[\w-]+|effect)\/[^"]*?)"\)/g, (_, path) => path.replace(/\/dist\/(?:dts\/)?/, "/"))
    .replace(/\{[^{}]{40,}\}/g, "{...}")
    .replace(/<[^<>]{40,}>/g, "<...>")
    .replace(/\s+/g, " ")
    .slice(0, 150)

const read = (name) => {
  const lines = fs.readFileSync(name, "utf8").replace(/\u001b\[[\d;]*m/g, "").split(/\r?\n/)
  const seen = new Set()
  const errors = []
  let printed = 0
  const exits = []
  for (const line of lines) {
    const exit = /^exit=(\d+)$/.exec(line)?.[1]
    if (exit !== undefined) exits.push(Number(exit))
    const found = LINE.exec(line)
    if (!found) continue
    const file = found[1] ?? "(no file)"
    if (!file.startsWith(under)) continue
    printed++
    // Two programs that share a file print its errors twice
    const place = [file, found[2] ?? found[4], found[3] ?? found[5], found[6], found[7]].join("|")
    if (seen.has(place)) continue
    seen.add(place)
    errors.push({ file, at: `${file}:${found[2] ?? found[4] ?? "?"}`, cause: `${found[6]}  ${causeOf(found[6], found[7])}` })
  }
  return { name, errors, printed, exits }
}

const group = (errors) => {
  const causes = new Map()
  for (const error of errors) {
    const one = causes.get(error.cause) ?? { count: 0, files: new Set(), first: error.at }
    one.count++
    one.files.add(error.file)
    causes.set(error.cause, one)
  }
  return causes
}

const total = (run) => {
  const files = new Set(run.errors.map((error) => error.file)).size
  console.log(`${run.name}: ${run.errors.length} errors in ${files} files${run.printed > run.errors.length ? ` (${run.printed} lines)` : ""}`)
  // tsc ends with 0, 1 or 2. Anything else is a crash, such as running out of memory, and a crashed checker prints few errors or none
  const crashed = run.exits.filter((exit) => exit > 2)
  if (crashed.length > 0) console.log(`  NOT A COUNT: a checker ended with exit=${crashed.join(", exit=")}`)
  else if (run.errors.length > 0 && run.exits.length === 0) console.log("  no exit= line in it, so it cannot be told whether the checker finished")
  else if (run.errors.length === 0 && (run.exits.length === 0 || run.exits.some((exit) => exit !== 0))) {
    console.log("  NOT A COUNT: no error line, and not every run says exit=0. Did the checker finish?")
    return false
  } else if (run.errors.length === 0) console.log(`  and ${run.exits.length === 1 ? "the checker" : `all ${run.exits.length} checkers`} ended with exit=0: clean`)
  return crashed.length === 0
}

const table = (rows) => {
  for (const [left, right] of rows) console.log(`${String(left).padStart(9)}  ${right}`)
}

const before = read(args[0])
let usable = total(before)

if (args.length === 2) {
  const after = read(args[1])
  usable = total(after) && usable
  const [was, is] = [group(before.errors), group(after.errors)]
  const change = after.errors.length - before.errors.length
  console.log(`change: ${change > 0 ? "+" : ""}${change}\n`)
  const rows = [...new Set([...was.keys(), ...is.keys()])]
    .map((cause) => ({ cause, was: was.get(cause)?.count ?? 0, is: is.get(cause)?.count ?? 0, first: is.get(cause)?.first }))
    .filter((row) => row.was !== row.is)
  const show = (title, wanted) => {
    const some = rows.filter(wanted).sort((a, b) => Math.abs(b.is - b.was) - Math.abs(a.is - a.was))
    if (some.length === 0) return
    console.log(`${title}: ${some.length} causes`)
    table(some.slice(0, top).map((row) => [`${row.was}>${row.is}`, `${row.cause}${row.first ? `  [${row.first}]` : ""}`]))
    console.log("")
  }
  show("NEW, not there before: read these first", (row) => row.was === 0)
  show("rose", (row) => row.was > 0 && row.is > row.was)
  show("fell", (row) => row.is > 0 && row.is < row.was)
  show("gone", (row) => row.is === 0)
} else if (parts > 0) {
  // Neighbours stay together: the files in path order, cut where a part is full
  const perFile = new Map()
  for (const error of before.errors) perFile.set(error.file, (perFile.get(error.file) ?? 0) + 1)
  const files = [...perFile].sort(([a], [b]) => (a < b ? -1 : 1))
  let left = before.errors.length
  let at = 0
  for (let part = 1; part <= parts && at < files.length; part++) {
    const share = left / (parts - part + 1)
    const mine = []
    let count = 0
    while (at < files.length && (part === parts || mine.length === 0 || count + files[at][1] / 2 <= share)) {
      count += files[at][1]
      mine.push(files[at++])
    }
    left -= count
    console.log(`\npart ${part}: ${count} errors in ${mine.length} files`)
    table(mine.map(([file, errors]) => [errors, file]))
  }
} else {
  const causes = [...group(before.errors)].sort(([, a], [, b]) => b.count - a.count)
  console.log(`${causes.length} causes, the biggest first\n`)
  table(causes.slice(0, top).map(([cause, one]) => [one.count, `${cause}  [${one.files.size} files, first ${one.first}]`]))
  if (causes.length > top) console.log(`\n... and ${causes.length - top} smaller ones (--top ${causes.length} shows all)`)
}
process.exitCode = usable ? 0 : 2
