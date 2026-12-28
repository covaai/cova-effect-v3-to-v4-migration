// A codemod in one file: it parses, it never type-checks, and it changes only the words a rule names.
// Use: node codemod.mjs <file>...   (it writes the files in place and prints what it did)
import ts from "typescript"
import fs from "node:fs"
import { pathToFileURL } from "node:url"

// Version 3's name -> version 4's, where a rename is all it takes.
const RENAMES = {
  Effect: { catchAll: "catch", catchAllCause: "catchCause", catchAllDefect: "catchDefect" }
}
// Names that need somebody who knows what the line is for. The codemod lists them and leaves them alone.
const QUESTIONS = {
  Effect: {
    fork: "should this end with its parent (forkChild), or go on (forkIn, forkDetach)?",
    forkDaemon: "forkDetach starts it later: does anything count on it having begun?"
  },
  DateTime: { add: "a time of day (setParts), or hours that really pass (add)?" }
}
const own = (table, module, name) => Object.hasOwn(table[module] ?? {}, name) ? table[module][name] : undefined

/** The local names under which this file holds a module of "effect": `import { Effect as Fx }` or `import * as Effect from "effect/Effect"`. */
const bindings = (file) => {
  const found = new Map()
  for (const node of file.statements) {
    if (!ts.isImportDeclaration(node) || !node.importClause?.namedBindings) continue
    const from = node.moduleSpecifier.text
    const named = node.importClause.namedBindings
    if (from === "effect" && ts.isNamedImports(named)) {
      for (const one of named.elements) found.set(one.name.text, (one.propertyName ?? one.name).text)
    }
    if (from.startsWith("effect/") && ts.isNamespaceImport(named)) found.set(named.name.text, from.slice("effect/".length))
  }
  return found
}

/** The names a declaration makes: `a`, or a, b and c in `{ a, x: [b, ...c] }`. */
const declared = (name) => ts.isIdentifier(name) ? [name.text] : (name.elements ?? []).flatMap((one) => one.name ? declared(one.name) : [])

/** Whether something around this name is called the same and hides the import: a parameter, a variable, a function or a class. */
const isHidden = (node) => {
  for (let at = node.parent; at; at = at.parent) {
    const own = [
      ...(at.parameters ?? []),
      ...(at.statements ?? []).flatMap((one) => one.declarationList?.declarations ?? (ts.isImportDeclaration(one) ? [] : [one])),
      ...(at.initializer?.declarations ?? []),  // for (const a of b)
      ...(at.variableDeclaration ? [at.variableDeclaration] : [])  // catch (a)
    ]
    if (own.some((one) => one.name && declared(one.name).includes(node.text))) return true
  }
  return false
}

/** One pass: the edits this text needs, and the places a person has to read. */
const edits = (text, name) => {
  const file = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true)
  const modules = bindings(file)
  const out = []
  const questions = []
  const ask = (node, question) => questions.push(`${name}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1} ${question}`)
  const visit = (node) => {
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && !isHidden(node.expression)) {
      const module = modules.get(node.expression.text)
      const next = own(RENAMES, module, node.name.text)
      if (next) out.push({ start: node.name.getStart(file), end: node.name.end, text: next })
      const question = own(QUESTIONS, module, node.name.text)
      if (question) ask(node, question)

      // Random.nextIntBetween(min, max) leaves max out on version 3 and takes it in on version 4: no type error says so
      if (module === "Random" && node.name.text === "nextIntBetween") {
        const call = node.parent
        const direct = ts.isCallExpression(call) && call.expression === node
        if (direct && call.arguments.length === 2 && !call.arguments.some(ts.isSpreadElement)) {
          const end = call.arguments[1].end
          out.push({ start: end, end, text: ", { halfOpen: true }" })
        } else if (!direct || call.arguments.length < 3) {
          ask(node, "nextIntBetween is not called with two arguments here")
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return { out, questions }
}

/** Applies a pass from the end of the file to its start, so that no edit moves another. Runs until a pass finds nothing. */
export const transform = (text, name = "file.ts") => {
  for (let pass = 0; pass < 10; pass++) {
    const { out, questions } = edits(text, name)
    if (out.length === 0) return { text, questions }
    for (const edit of out.sort((a, b) => b.start - a.start)) {
      text = text.slice(0, edit.start) + edit.text + text.slice(edit.end)
    }
  }
  throw new Error(`${name}: still changing after ten passes`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const path of process.argv.slice(2)) {
    const before = fs.readFileSync(path, "utf8")
    const { text, questions } = transform(before, path)
    if (text !== before) fs.writeFileSync(path, text)
    console.log(text === before ? "same   " : "changed", path)
    for (const question of questions) console.log("read   ", question)
  }
}
