#!/usr/bin/env node
// Is a new name only a new name? Reads the type declarations of both versions for every Effect name the inventory found, and
// says where the arguments, the result or the kind of thing changed too. Also for names that stayed the same.
//
//   node compare-names.mjs migration/inventory.tsv --v3 node_modules --v4 ../effect-4/node_modules [--out migration/names.tsv]
//
// The inventory has to be made with --guide and --v4, since that is where the new names come from. Both folders are the node_modules
// that effect is installed in, or the package itself, as for inventory.mjs. They are read, not run:
//   npm install --prefix ../effect-4 --ignore-scripts effect@4.2.2 @effect/platform-node@4.2.2     (and what else you use)
//
// same shape          a plain rename, or nothing to do, as far as the declaration shows. It says nothing about behaviour
// one more, optional  only optional arguments were added, so your calls still fit. Read what happens without the new one: a default
//                     may have changed, as in Random.nextIntBetween
// other arguments     there are more, fewer, or they come in another order of calls: a codemod that swaps the name alone is wrong
// other result        the same arguments, and another type comes back. An Either that is a Result now does not count
// other kind          a function became a value, or a value a function
// other words         the same shape, and the parameters are called something else. Mostly nothing, and sometimes a new meaning
// by hand             no single new name to compare with
// It compares outlines, not whole types, so read the two outlines it prints before you decide.
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

const args = process.argv.slice(2)
const option = (name) => {
  const at = args.indexOf(name)
  return at === -1 ? undefined : args.splice(at, 2)[1]
}
const [given3, given4, out, typescript] = ["--v3", "--v4", "--out", "--typescript"].map(option)
if (args.length !== 1 || !given3 || !given4) {
  console.error("use: node compare-names.mjs <inventory.tsv> --v3 <node_modules> --v4 <node_modules> [--out names.tsv] [--typescript <path>]")
  process.exit(64)
}
const [v3, v4] = [[given3, "dist/dts", 3], [given4, "dist", 4]].map(([given, dist, version]) => {
  const found = [path.resolve(given), path.resolve(given, "..")].find((folder) => fs.existsSync(path.join(folder, "effect", dist, "Effect.d.ts")))
  if (found) return found
  console.error(`no version ${version} of effect in ${given}: give the node_modules it is installed in, or the package itself`)
  process.exit(64)
})

const ts = (() => {
  const from = createRequire(path.resolve("package.json"))
  for (const name of [typescript && path.resolve(typescript), "typescript", "@typescript/typescript6"].filter(Boolean)) {
    try {
      const loaded = from(name)
      if (typeof loaded.createSourceFile === "function") return loaded
    } catch {}
  }
  console.error("no TypeScript with a JavaScript API here. TypeScript 7 has none: install @typescript/typescript6 beside it, or pass --typescript <path>")
  process.exit(64)
})()

/** "effect/Schema" -> the names its declaration file exports, each with the statements that declare it. */
const known = new Map()
const declarationsOf = (folder, module) => {
  const parts = module.split("/")
  const name = parts.slice(0, module.startsWith("@") ? 2 : 1).join("/")
  const rest = parts.slice(module.startsWith("@") ? 2 : 1).join("/") || "index"
  const file = ["dist/dts", "dist"].map((dist) => path.join(folder, name, dist, `${rest}.d.ts`)).find((one) => fs.existsSync(one))
  if (!file) return undefined
  if (known.has(file)) return known.get(file)
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true)
  const local = new Map()
  const exported = new Map()
  const elsewhere = new Map()
  const namespaces = new Map()
  const beside = (specifier) => path.posix.join(path.posix.dirname(module), specifier.replace(/\.[jt]s$/, ""))
  const add = (name, node, isExported) => {
    local.set(name, [...(local.get(name) ?? []), node])
    if (isExported) exported.set(name, name)
  }
  for (const node of source.statements) {
    const isExported = node.modifiers?.some((one) => one.kind === ts.SyntaxKind.ExportKeyword) ?? false
    if (ts.isVariableStatement(node)) for (const one of node.declarationList.declarations) add(one.name.text, one, isExported)
    else if (ts.isImportDeclaration(node)) {
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamespaceImport(bindings)) namespaces.set(bindings.name.text, beside(node.moduleSpecifier.text))
    } else if (node.name) add(node.name.text, node, isExported)
    else if (ts.isExportDeclaration(node) && node.exportClause?.elements) {
      for (const one of node.exportClause.elements) {
        const own = (one.propertyName ?? one.name).text
        if (node.moduleSpecifier) elsewhere.set(one.name.text, [beside(node.moduleSpecifier.text), own])
        else exported.set(one.name.text, own)
      }
    }
  }
  const found = { source, local, elsewhere, namespaces, folder, get: (name) => local.get(exported.get(name)) }
  known.set(file, found)
  return found
}

const isTypeOnly = (node) => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)

/** The outline of a declaration: its kind, and for something that can be called one line for each way to call it. */
const outline = (file, name, asType = false) => {
  const nodes = asType ? file?.get(name)?.filter(isTypeOnly) : file?.get(name)
  if (!nodes && file?.elsewhere.has(name)) {
    const [module, own] = file.elsewhere.get(name)
    return outline(declarationsOf(file.folder, module), own, asType)
  }
  if (!nodes) return undefined
  const calls = []
  let kind = "type"
  const lastWord = (type) => type.typeName.getText(file.source).split(".").pop()
  const result = (type) => {
    if (!type) return "?"
    if (ts.isFunctionTypeNode(type)) return `${parameters(type)} => ${result(type.type)}`
    if (ts.isTypePredicateNode(type)) return "is"
    // A type the caller decides, such as A or S["Type"], or one that has to be worked out: an outline cannot compare those
    if (ts.isConditionalTypeNode(type) || ts.isIndexedAccessTypeNode(type)) return "?"
    if (ts.isTypeReferenceNode(type) && !type.typeArguments && /^[A-Z][A-Z\d]{0,2}$/.test(type.typeName.getText(file.source))) return "?"
    if (ts.isTypeReferenceNode(type)) {
      const name = lastWord(type)
      // SqlSchema.findOne gave an Effect of an Option, and gives an Effect of the row itself now
      const inside = name === "Effect" && type.typeArguments?.[0] && ts.isTypeReferenceNode(type.typeArguments[0]) ? lastWord(type.typeArguments[0]) : ""
      return /^(Option|Either|Result|Exit)$/.test(inside) ? `${name}<${inside}>` : name
    }
    return ts.isTypeLiteralNode(type) || ts.isTypeOperatorNode(type) || ts.isIntersectionTypeNode(type) ? "?" : type.getText(file.source).replace(/\s+/g, " ").slice(0, 30)
  }
  const parameters = (node) =>
    `(${node.parameters.map((one) => `${one.dotDotDotToken ? "..." : ""}${ts.isIdentifier(one.name) ? one.name.text : "{}"}${one.questionToken ? "?" : ""}`).join(", ")})`
  const call = (node) => calls.push(`${parameters(node)} => ${result(node.type)}`)
  const ofType = (type, depth = 0) => {
    if (!type || depth > 4) return
    if (ts.isParenthesizedTypeNode(type)) return ofType(type.type, depth)
    if (ts.isFunctionTypeNode(type)) call(type)
    if (ts.isTypeLiteralNode(type)) for (const one of type.members) if (ts.isCallSignatureDeclaration(one)) call(one)
    if (ts.isIntersectionTypeNode(type)) for (const one of type.types) ofType(one, depth + 1)
    const refersTo = ts.isTypeReferenceNode(type) ? type.typeName : ts.isTypeQueryNode(type) ? type.exprName : undefined
    // `const optionalKey: optionalKeyLambda`: what it can do is written at the interface of that name
    // A type and a value may have one name. `const A: Service<...>` is the interface, `const a: typeof make` the value
    const isType = ts.isTypeReferenceNode(type)
    if (refersTo && ts.isIdentifier(refersTo)) for (const one of file.local.get(refersTo.text) ?? []) if (isTypeOnly(one) === isType) ofDeclaration(one, depth + 1)
    // `const is: typeof SchemaParser.is`: the same, in another module
    if (refersTo && ts.isQualifiedName(refersTo) && ts.isIdentifier(refersTo.left) && file.namespaces.has(refersTo.left.text)) {
      const there = outline(declarationsOf(file.folder, file.namespaces.get(refersTo.left.text)), refersTo.right.text, isType)
      calls.push(...(there?.calls ?? []))
    }
  }
  const ofDeclaration = (node, depth = 0) => {
    if (ts.isFunctionDeclaration(node)) call(node)
    if (ts.isVariableDeclaration(node)) ofType(node.type, depth)
    if (ts.isTypeAliasDeclaration(node) && depth > 0) ofType(node.type, depth)
    if (ts.isInterfaceDeclaration(node) && depth > 0) for (const one of node.members) if (ts.isCallSignatureDeclaration(one)) call(one)
  }
  for (const node of nodes) {
    // Many schemas were classes on version 3 and are plain values on version 4, and are used alike
    if (ts.isClassDeclaration(node) || ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) kind = "value"
    ofDeclaration(node, asType ? 1 : 0)
  }
  if (calls.length > 0) kind = "function"
  return { kind, calls: [...new Set(calls)] }
}

/** "(self, f?) => Effect" as its arguments and its result, and the same with the words taken out: "(_, _?)" */
const split = (call) => {
  const at = call.lastIndexOf(" => ")
  const given = call.slice(0, at)
  const shape = given.replace(/\{\}|\w+/g, "_")
  // Every Either is a Result now: that is one change for all of them, and none of this name
  return { given, shape, back: call.slice(at + 4).replace(/\bEither\b/, "Result"), needed: shape.replace(/(, )?_\?(?=[,)])/g, "").replaceAll("(, ", "("), optional: shape.split("?").length - 1 }
}
const verdict = (was, is) => {
  if (was.kind !== is.kind) return "other kind"
  const [before, after] = [was, is].map((one) => one.calls.map(split))
  const same = (one) => after.filter((other) => other.shape === one.shape)
  const more = (one) => after.filter((other) => other.needed === one.needed && other.optional > one.optional)
  if (before.some((one) => same(one).length === 0)) return before.every((one) => same(one).length + more(one).length > 0) ? "one more, optional" : "other arguments"
  if (before.some((one) => one.back !== "?" && same(one).every((other) => other.back !== "?" && other.back.replace(/^\$/, "") !== one.back.replace(/\$$/, "")))) return "other result"
  return before.every((one) => same(one).some((other) => other.given === one.given)) ? "same shape" : "other words"
}

const [head, ...lines] = fs.readFileSync(args[0], "utf8").trimEnd().split("\n").map((line) => line.split("\t"))
const column = (name) => head.indexOf(name)
if (column("version 4") === -1) throw new Error(`${args[0]} is not an inventory made by inventory.mjs`)
const modulesOf4 = (() => {
  const base = path.join(v4, "effect", "dist")
  const found = new Map()
  for (const file of fs.readdirSync(base, { recursive: true }).map(String)) {
    if (!file.endsWith(".d.ts") || file.includes("internal")) continue
    const name = file.slice(0, -5).split(path.sep).join("/")
    const last = name.split("/").pop()
    found.set(last, [...(found.get(last) ?? []), `effect/${name}`])
  }
  return found
})()

const rows = lines.map((line) => {
  const [module, member, uses] = [line[column("module")], line[column("member")], Number(line[column("uses")])]
  // "Context.Reference<Shape>" and "Schema.Union(members)" name one thing, "Schema.optional / Schema.optionalKey" does not
  const target = line[column("version 4")].replace(/^(\w+\.\w+)(<[^>]*>|\([\w, ]*\))$/, "$1")
  const row = { module, member, uses, target: target || member, first: line[column("first place")] }
  const was = outline(declarationsOf(v3, module), member)
  if (!was) return { ...row, verdict: "by hand", why: "not declared by itself in version 3" }
  const last = module.split("/").pop()
  // "Schema.isBetween", or with its whole path "effect/sql/SqlSchema#findOne"
  const [, folder, place, name] = target ? (/^(?:([\w@/-]+)\/)?(\w+)[.#](\w+)$/.exec(target) ?? []) : [, , last, member]
  if (!name) return { ...row, verdict: "by hand", why: "no single new name", was }
  const places = [...(folder ? [`${folder}/${place}`] : []), module, `${path.posix.dirname(module)}/${place}`, ...(modulesOf4.get(place) ?? [])].filter((one) => one.split("/").pop() === place)
  const is = places.map((one) => outline(declarationsOf(v4, one), name)).find(Boolean)
  if (!is) return { ...row, verdict: "by hand", why: "not found in version 4", was }
  return { ...row, verdict: verdict(was, is), was, is }
})

const count = new Map()
for (const row of rows) count.set(row.verdict, [(count.get(row.verdict)?.[0] ?? 0) + 1, (count.get(row.verdict)?.[1] ?? 0) + row.uses])
console.log(`${rows.length} names compared`)
for (const [name, [names, uses]] of [...count].sort(([, a], [, b]) => b[0] - a[0])) console.log(`${String(names).padStart(6)} names, ${String(uses).padStart(6)} uses: ${name}`)
const show = (one) => (one ? `${one.kind}${one.calls.length > 0 ? ` ${one.calls.join(" | ")}` : ""}` : "")
if (out) {
  const text = rows.map((row) => [row.verdict, row.module, row.member, row.target, row.uses, row.first, row.why ?? "", show(row.was), show(row.is)].join("\t"))
  fs.writeFileSync(out, `verdict\tmodule\tmember\tversion 4\tuses\tfirst place\twhy\twas\tis\n${text.join("\n")}\n`)
}
const changed = rows.filter((row) => /^other (arguments|result|kind)/.test(row.verdict)).sort((a, b) => b.uses - a.uses)
for (const row of changed.slice(0, 15)) {
  console.log(`\n${row.verdict}: ${row.module.split("/").pop()}.${row.member} -> ${row.target}   (${row.uses} uses, first ${row.first})\n  was ${show(row.was)}\n  is  ${show(row.is)}`)
}
if (changed.length > 15) console.log(`\n... and ${changed.length - 15} more${out ? ` in ${out}` : ": --out names.tsv writes them all"}`)
