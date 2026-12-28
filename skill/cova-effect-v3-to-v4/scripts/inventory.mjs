#!/usr/bin/env node
// Lists which members of Effect a codebase uses, how often, and what Effect's own migration reference says about each.
//
//   node inventory.mjs --root . --out migration/inventory.tsv
//     --guide path/to/v3-to-v4.md     joins Effect's rename map (https://github.com/Effect-TS/effect, folder migration/)
//     --v4 path/to/node_modules       where version 4 is installed: finds old names that still exist with a new meaning (SWAPPED)
//     --read-by files.txt             what the type checker reads (npx tsc --listFilesOnly): names the files nobody checks
//     --old                           after the move: fail while a name is left that version 4 does not have, and list the places
//                                     that read an old Either, compare with an old error name or say InstanceType<typeof Service>,
//                                     which is any on version 4, for a person to look at
//     --typescript <path>             a TypeScript with a JavaScript API, if the project's own has none
//
// Parses each file by itself and never type-checks. It leaves migration/ out: the tools of the move are not your code. It sees what is
// read from an import (Effect.map, S.Struct, pipe) and Effect's package names inside other strings. It does NOT see methods on values,
// such as schema.annotations(...), Service.Default or result.left: the type checker counts those once the version has changed.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

const args = process.argv.slice(2)
const option = (name) => {
  const at = args.indexOf(name)
  if (at === -1) return undefined
  const value = args[at + 1]
  if (value === undefined || value.startsWith("--")) {
    console.error(`${name} needs a value`)
    process.exit(64)
  }
  return value
}
const root = path.resolve(option("--root") ?? ".")

const loadTypeScript = () => {
  const from = createRequire(path.join(root, "package.json"))
  for (const name of [option("--typescript"), "typescript", "@typescript/typescript6"]) {
    if (!name) continue
    try {
      const loaded = from(name.startsWith(".") ? path.resolve(name) : name)
      if (typeof loaded.createSourceFile === "function") return loaded
    } catch {}
  }
  console.error("no TypeScript with a JavaScript API here. TypeScript 7 has none: install @typescript/typescript6 beside it, or pass --typescript <path>")
  process.exit(64)
}
const ts = loadTypeScript()

/** The folder of version 4's package. Its node_modules will do too. Without its declarations every SWAPPED row would be missing, and nothing would say so */
const v4 = (() => {
  const given = option("--v4")
  if (!given) return undefined
  const found = [path.resolve(given), path.resolve(given, "effect")].find((folder) => fs.existsSync(path.join(folder, "dist", "Effect.d.ts")))
  if (found) return found
  console.error(`no version 4 of effect in ${given}: give the node_modules it is installed in, or the package itself`)
  process.exit(64)
})()

const isEffect = (name) => /^(effect|@effect\/[\w-]+|@effect-atom\/[\w-]+)(\/|$)/.test(name)
// Version 3's own error names, which version 4 changed. As text they still compile, and never match again
const OLD_TAG = /^(NoSuchElement|Timeout|IllegalArgument|Interrupted|Runtime|ExceededCapacity|Unknown|InvalidPubSubCapacity)Exception$|^(ParseError|RequestError|SystemError)$/
const isTest = (file) => /(^|\/)(__tests__|tests?)\/|\.(test|spec)\.[cm]?[jt]sx?$/.test(file)

const listFiles = () => {
  try {
    return execFileSync("git", ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "ignore"] })
      .toString().split("\0").filter(Boolean)
  } catch {
    return fs.readdirSync(root, { recursive: true }).map(String)
  }
}
const files = [...new Set(listFiles())]
  .filter((file) => /\.[cm]?[jt]sx?$/.test(file) && !/\.d\.[cm]?ts$/.test(file) && !/^migration\/|(^|\/)(node_modules|dist|build|\.git)\//.test(file))
  .filter((file) => fs.existsSync(path.join(root, file)))
  .sort()

const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : undefined)

const members = new Map()
const withEffect = []
const inStrings = []
const toRead = []

for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), "utf8")
  if (!/effect|Exception|ParseError|RequestError|SystemError|InstanceType</.test(text)) continue
  const source = parse(file, text)
  /** local name -> the module it stands for ("effect/Schema"), or the package root it was taken from with its own name */
  const modules = new Map()
  let importsEffect = false
  const add = (module, member, node) => {
    const key = `${module}\t${member}`
    const one = members.get(key) ?? { uses: 0, inTests: 0, files: new Set(), first: "" }
    one.uses++
    if (isTest(file)) one.inTests++
    one.files.add(file)
    one.first ||= `${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`
    members.set(key, one)
  }
  for (const node of source.statements) {
    const from = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier?.text
    if (!from || !isEffect(from)) continue
    importsEffect = true
    // "effect" and "@effect/platform" hand out modules, "effect/Schema" hands out members
    const isBarrel = from.split("/").length === (from.startsWith("@") ? 2 : 1)
    const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause
    if (!bindings) continue
    if (ts.isNamespaceImport(bindings)) modules.set(bindings.name.text, from)
    if (!bindings.elements) continue
    for (const one of bindings.elements) {
      const name = (one.propertyName ?? one.name).text
      if (isBarrel && /^[A-Z]/.test(name)) modules.set(one.name.text, `${from}/${name}`)
      else add(from, name, one)
    }
  }
  const where = (node) => `${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`
  const visit = (node) => {
    // The two halves of an Either are called success and failure on version 4. Where a type is lost, nothing reports the old names
    if (importsEffect && ts.isPropertyAccessExpression(node) && /^(left|right)$/.test(node.name.text)) toRead.push(`${where(node)}  .${node.name.text}`)
    // Of a service class this is any on version 4, and no type error says so. Of any other class it is fine.
    // Also in files that import no Effect themselves, only a service of yours
    if (ts.isTypeReferenceNode(node) && node.typeName.getText(source) === "InstanceType" && node.typeArguments?.[0] && ts.isTypeQueryNode(node.typeArguments[0])) {
      toRead.push(`${where(node)}  ${node.getText(source).replace(/\s+/g, " ")}`)
    }
    if (ts.isStringLiteralLike(node) && (OLD_TAG.test(node.text) || (importsEffect && /^(Left|Right)$/.test(node.text)))) toRead.push(`${where(node)}  "${node.text}"`)
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && modules.has(node.expression.text)) {
      add(modules.get(node.expression.text), node.name.text, node)
    }
    if (ts.isQualifiedName(node) && !ts.isQualifiedName(node.parent)) {
      const names = node.getText(source).replace(/\s/g, "").split(".")
      if (modules.has(names[0])) add(modules.get(names[0]), names.slice(1).join("."), node)
    }
    if (ts.isStringLiteralLike(node) && isEffect(node.text) && !ts.isImportDeclaration(node.parent) && !ts.isExportDeclaration(node.parent)) {
      inStrings.push(`${where(node)}  "${node.text}"`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  if (importsEffect) withEffect.push(file)
}

// ---- Effect's own reference: "- `Effect.catchAll` -> `Effect.catch`: Rename to ..." under "### `effect/Effect`"
const guide = new Map()
const movedTo = new Map()
/** "SqlSchema.findOne" -> the version 3 names of that module which are called so now */
const tookOver = new Map()
/** The last word of a name as the reference writes it: "Schema.Date", "Schema.Option(value)", "effect/sql/SqlSchema#findOne" */
const last = (name) => name.replace(/[(<[].*$/, "").split(/[.#]/).pop()
if (option("--guide")) {
  let module = ""
  for (const line of fs.readFileSync(option("--guide"), "utf8").split("\n")) {
    module = /^### `([^`]+)`/.exec(line)?.[1] ?? module
    const moved = /^((?:@effect|effect)\S*) -> (\S+)/.exec(line)
    // A few modules were split in two, so a module can have more than one place to go
    if (moved) movedTo.set(moved[1], [...(movedTo.get(moved[1]) ?? []), moved[2]])
    const row = /^- `([^`]+)`(?: -> `([^`]+)`)?: ?(.*)$/.exec(line)
    if (!row || !module) continue
    const member = row[1].slice(row[1].indexOf(".") + 1)
    guide.set(`${module}\t${member}`, { target: row[2] ?? "", note: row[3] })
    const [, place, name] = /(?:^|\/)(\w+)[.#](\w+)$/.exec(row[2] ?? "") ?? []
    if (name && name !== member && place === module.split("/").pop()) tookOver.set(`${module}\t${name}`, [...(tookOver.get(`${module}\t${name}`) ?? []), member])
  }
  if (guide.size === 0) {
    console.error("no rows found in --guide: is it migration/v3-to-v4.md of the effect repository?")
    process.exit(64)
  }
}

/** The names a module of the installed version 4 exports, or undefined when it has no such module. */
const exportsOf = (() => {
  const known = new Map()
  const folder = v4 && path.join(v4, "dist")
  const read = (file) => {
    if (!fs.existsSync(file)) return undefined
    const names = new Set()
    for (const node of parse(file, fs.readFileSync(file, "utf8")).statements) {
      if (ts.isExportDeclaration(node) && node.exportClause?.elements) for (const one of node.exportClause.elements) names.add(one.name.text)
      else if (ts.isExportDeclaration(node) && !node.exportClause) for (const name of read(path.resolve(path.dirname(file), node.moduleSpecifier.text.replace(/\.js$/, ".d.ts"))) ?? []) names.add(name)
      else if (node.modifiers?.some((one) => one.kind === ts.SyntaxKind.ExportKeyword)) {
        if (node.name) names.add(node.name.text)
        for (const one of node.declarationList?.declarations ?? []) names.add(one.name.text)
      }
    }
    return names
  }
  return (module) => {
    if (!folder || !module.startsWith("effect/")) return undefined
    if (!known.has(module)) known.set(module, read(path.join(folder, `${module.slice("effect/".length)}.d.ts`)))
    return known.get(module)
  }
})()

/** Whether the installed version 4 has this name where the module went: undefined when that cannot be told. */
const isThere = (module, member) => {
  const places = (movedTo.get(module) ?? [module]).map(exportsOf).filter(Boolean)
  return places.length === 0 ? undefined : places.some((names) => names.has(member.split(".")[0]))
}

const judge = (module, member) => {
  const row = guide.get(`${module}\t${member}`)
  const stillThere = isThere(module, member)
  if (!row) {
    // No row for Either.flatMap, and one for its module: Either is called Result now
    const module4 = movedTo.get(module)?.length === 1 ? movedTo.get(module)[0].split("/").pop() : undefined
    const target = module4 && module4 !== module.split("/").pop() && stillThere ? `${module4}.${member}` : ""
    // SqlSchema.single is called findOne now, so what was findOne before has gone somewhere else. The reference has no row for it
    const old = tookOver.get(`${module}\t${member}`)
    if (old && stillThere !== false && !target) return { status: "same name, took over another", target, note: `Version 3's ${old.join(", ")} is called this on version 4. Read both declarations: yours may have another name now` }
    return { status: guide.size === 0 ? "" : stillThere === false ? "GONE, not in the guide" : target ? "new name or shape" : "same name", target, note: "" }
  }
  if (/^TODO/.test(row.note)) return { status: "no guidance", ...row }
  if (row.target === "none") return { status: "removed", ...row }
  // Effect.Service became Context.Service: the same last word, in another module
  if (stillThere !== false && row.target.split(" / ").some((target) => last(target) === last(member))) return { status: "same name, read the note", ...row }
  return { status: stillThere ? "SWAPPED: the old name lives on with another meaning" : "new name or shape", ...row }
}

const rows = [...members].map(([key, one]) => {
  const [module, member] = key.split("\t")
  return { module, member, ...one, ...judge(module, member) }
}).sort((a, b) => b.uses - a.uses || (a.module + a.member < b.module + b.member ? -1 : 1))

const out = option("--out")
if (out) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
  const lines = rows.map((row) => [row.module, row.member, row.uses, row.inTests, row.files.size, row.status, row.target, row.first, row.note].join("\t"))
  fs.writeFileSync(out, ["module\tmember\tuses\tin tests\tfiles\tstatus\tversion 4\tfirst place\tnote", ...lines].join("\n") + "\n")
}

const tests = withEffect.filter(isTest).length
console.log(`${withEffect.length} files import Effect: ${withEffect.length - tests} of the product, ${tests} tests (of ${files.length} script files)`)
console.log(`${rows.length} different members, used ${rows.reduce((sum, row) => sum + row.uses, 0)} times${out ? `, written to ${out}` : ""}`)
const statuses = new Map()
for (const row of rows) if (row.status) statuses.set(row.status, [(statuses.get(row.status)?.[0] ?? 0) + 1, (statuses.get(row.status)?.[1] ?? 0) + row.uses])
for (const [status, [count, uses]] of [...statuses].sort(([, a], [, b]) => b[1] - a[1])) console.log(`${String(uses).padStart(8)} uses of ${String(count).padStart(4)} members: ${status}`)
if (inStrings.length > 0) console.log(`${inStrings.length} strings name an Effect package (mocks, settings), the first: ${inStrings.slice(0, 3).join(", ")}`)

if (option("--read-by")) {
  const checked = new Set(fs.readFileSync(option("--read-by"), "utf8").split(/\r?\n/).filter(Boolean).map((file) => path.resolve(root, file)))
  const unread = withEffect.filter((file) => !checked.has(path.join(root, file)))
  console.log(`${unread.length} files with Effect are read by no type check in ${option("--read-by")}`)
  for (const file of unread.slice(0, 20)) console.log(`          ${file}`)
}
if (args.includes("--old")) {
  if (!option("--guide") || !v4) {
    console.error("--old needs --guide and --v4")
    process.exit(64)
  }
  // On version 4 a swapped name is right or wrong by its meaning: it is counted above, and does not fail this check
  const isOld = (row) => {
    if (movedTo.has(row.module) && !movedTo.get(row.module).includes(row.module)) return true
    return row.status.startsWith("GONE") || (["new name or shape", "removed"].includes(row.status) && isThere(row.module, row.member) !== true)
  }
  const wrong = rows.filter(isOld)
  for (const row of wrong) console.log(`OLD  ${row.first}  ${row.module} ${row.member}${row.target ? ` -> ${row.target}` : movedTo.has(row.module) ? ` -> ${movedTo.get(row.module).join(" or ")}` : ""}`)
  for (const place of toRead) console.log(`READ ${place}`)
  if (toRead.length > 0) console.log(`${toRead.length} places to read: they may be your own names, or version 3's that no type check can see. They do not fail this check`)
  console.log(wrong.length === 0 ? "no name of version 3 left" : `${wrong.length} names of version 3 left`)
  process.exitCode = wrong.length === 0 ? 0 : 1
}
