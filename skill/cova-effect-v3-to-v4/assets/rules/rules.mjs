// The codemods that nearly every move from Effect 3 to 4 needs, to start your own from. Written for 3.22 to 4.2.2.
//
// A rule gets one file and says what to change in it: it never prints a file, never type-checks, and lists what it can't decide.
// To add one: a case in check.mjs first, then the rule here. A rule must be able to run again on what it wrote. One that can't,
// because its old name still exists on version 4 and means something else, goes into ONCE as well, as `swapped` does.
import { createRequire } from "node:module"

const ts = (() => {
  const from = createRequire(import.meta.url)
  for (const name of [process.env.MIGRATION_TYPESCRIPT, "typescript", "@typescript/typescript6"].filter(Boolean)) {
    try {
      const loaded = from(name)
      if (typeof loaded.createSourceFile === "function") return loaded
    } catch {}
  }
  throw new Error("no TypeScript with a JavaScript API here. TypeScript 7 has none: npm install -D @typescript/typescript6, or set MIGRATION_TYPESCRIPT to one")
})()

// Where the modules of version 3 live now: the import map at the top of Effect's migration/v3-to-v4.md. "HttpApp:HttpEffect" has a
// new name too. Not here: modules that were cut in two (Model of @effect/sql, Persistence, EventLogServer, EventLogRemote) or dropped.
const PLACES = {
  "@effect/platform": {
    "effect": "ChannelSchema Error:PlatformError FileSystem Path Terminal",
    "effect/encoding": "MsgPack:SchemaBinary Ndjson",
    "effect/http": "Cookies Etag FetchHttpClient Headers HttpApp:HttpEffect HttpBody HttpClient HttpClientError HttpClientRequest HttpClientResponse HttpIncomingMessage HttpMethod HttpMiddleware HttpPlatform HttpRouter HttpServer HttpServerError HttpServerRequest HttpServerRespondable HttpServerResponse HttpTraceContext Multipart Template Url UrlParams",
    "effect/http-api": "HttpApi HttpApiBuilder HttpApiClient HttpApiEndpoint HttpApiError HttpApiGroup HttpApiMiddleware HttpApiScalar HttpApiSchema HttpApiSecurity HttpApiSwagger OpenApi",
    "effect/persistence": "KeyValueStore",
    "effect/process": "Command:ChildProcess CommandExecutor:ChildProcessSpawner",
    "effect/socket": "Socket SocketServer",
    "effect/workers": "Transferable Worker WorkerError WorkerRunner"
  },
  "@effect/rpc": { "effect/rpc": "Rpc RpcClient RpcClientError RpcGroup RpcMessage RpcMiddleware RpcSchema RpcSerialization RpcServer RpcTest RpcWorker" },
  "@effect/sql": { "effect/sql": "Migrator SqlClient SqlConnection SqlError SqlResolver SqlSchema SqlStream Statement", "effect/eventlog": "SqlEventJournal" },
  "@effect/ai": { "effect/ai": "AiError Chat EmbeddingModel IdGenerator LanguageModel McpSchema McpServer Model Prompt Response Telemetry Tokenizer Tool Toolkit" },
  "@effect/cli": { "effect/cli": "Args:Argument BuiltInOptions:GlobalFlag Command CommandDescriptor:Completions HelpDoc Options:Flag Primitive Prompt ValidationError:CliError" },
  "@effect/cluster": { "effect/cluster": "ClusterCron ClusterError ClusterMetrics ClusterSchema ClusterWorkflowEngine DeliverAt Entity EntityAddress EntityId EntityProxy EntityProxyServer EntityResource EntityType Envelope HttpRunner K8sHttpClient MachineId Message MessageStorage Reply Runner RunnerAddress RunnerHealth RunnerServer RunnerStorage Runners ShardId Sharding ShardingConfig ShardingRegistrationEvent SingleRunner Singleton SingletonAddress Snowflake SocketRunner SqlMessageStorage SqlRunnerStorage TestRunner" },
  "@effect/workflow": { "effect/workflow": "Activity DurableClock DurableDeferred DurableQueue Workflow WorkflowEngine WorkflowProxy WorkflowProxyServer" },
  "@effect/experimental": {
    "effect/devtools": "DevTools", "effect/encoding": "Sse", "effect/eventlog": "Event EventGroup EventJournal EventLog EventLogEncryption",
    "effect/persistence": "PersistedCache PersistedQueue RateLimiter", "effect/reactivity": "Reactivity", "effect/schema": "VariantSchema"
  },
  "@effect/opentelemetry": { "effect/observability": "Otlp OtlpLogger OtlpMetrics OtlpResource OtlpSerialization OtlpTracer" },
  "@effect/platform-node": { "@effect/platform-node": "NodeContext:NodeServices" },
  "@effect/platform-bun": { "@effect/platform-bun": "BunContext:BunServices" },
  "effect": { "effect/testing": "TestClock" }
}
/** "@effect/platform" -> "HttpApp" -> { place: "effect/http", name: "HttpEffect" } */
export const MOVED = Object.fromEntries(Object.entries(PLACES).map(([from, places]) => [from, Object.fromEntries(
  Object.entries(places).flatMap(([place, names]) => names.split(" ").map((one) => [one.split(":")[0], { place, name: one.split(":").at(-1) }]))
)]))
/** These packages are part of `effect` now, or gone: nothing may go on importing them. */
const MERGED = /^@effect\/(platform|rpc|sql|ai|cli|cluster|workflow|experimental)$/

const EITHER = {
  Either: "Result", Left: "Failure", Right: "Success", left: "fail", right: "succeed", isEither: "isResult", isLeft: "isFailure", isRight: "isSuccess",
  getLeft: "getFailure", getRight: "getSuccess", mapLeft: "mapError", filterOrLeft: "filterOrFail", fromNullable: "fromNullishOr"
}
/** Plain renames: the same arguments, the same result. Add yours from the rows of names.tsv that say "same shape", after a look at each. */
const RENAMES = {
  Effect: { catchAll: "catch", catchAllCause: "catchCause", catchAllDefect: "catchDefect", either: "result" }
}

/** The old name lives on with another meaning: Schema.Date read text, and holds a Date now. Add yours from the rows marked SWAPPED. */
const SWAPPED = {
  Date: "DateFromString", DateFromSelf: "Date", DateTimeUtc: "DateTimeUtcFromString", DateTimeUtcFromSelf: "DateTimeUtc",
  BigInt: "BigIntFromString", BigIntFromSelf: "BigInt", URL: "URLFromString", URLFromSelf: "URL"
}

export const RULES = {
  // import { HttpClient, FileSystem } from "@effect/platform"  ->  one import for each place they live in now
  imports: ({ file, each, replace, ask }) => {
    const known = (from, name) => Object.hasOwn(MOVED, from) && Object.hasOwn(MOVED[from], name) ? MOVED[from][name] : undefined
    const quote = (node) => node.getText(file)[0]
    for (const node of file.statements) {
      const from = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier?.text
      if (!from || !Object.hasOwn(MOVED, from)) continue
      const isImport = ts.isImportDeclaration(node)
      const names = (isImport ? node.importClause?.namedBindings : node.exportClause)?.elements
      if (!names || node.importClause?.name) {
        if (MERGED.test(from)) ask(node, `${from} is taken in as a whole: name what is used`)
        continue
      }
      /** place -> what goes there. What this map does not know stays where it is */
      const groups = new Map()
      for (const one of names) {
        const [own, local] = [(one.propertyName ?? one.name).text, one.name.text]
        const moved = known(from, own)
        if (!moved && MERGED.test(from)) ask(one, `${own} of ${from}: this rule does not know where it is now`)
        const name = moved?.name ?? own
        const words = `${one.isTypeOnly ? "type " : ""}${name === local ? name : `${name} as ${local}`}`
        groups.set(moved?.place ?? from, [...(groups.get(moved?.place ?? from) ?? []), { one, words }])
      }
      const changed = [...groups].flatMap(([place, all]) => all.filter(({ one, words }) => place !== from || words !== one.getText(file)))
      if (changed.length === 0) continue
      if (groups.size === 1) {
        // The usual case: the names stay as they stand, with their line breaks and comments
        const [[place, all]] = groups
        replace(node.moduleSpecifier, `${quote(node.moduleSpecifier)}${place}${quote(node.moduleSpecifier)}`)
        for (const { one, words } of all) if (words !== one.getText(file)) replace(one, words)
      } else {
        const start = isImport ? `import ${node.importClause.isTypeOnly ? "type " : ""}` : `export ${node.isTypeOnly ? "type " : ""}`
        const end = file.text.slice(node.moduleSpecifier.end, node.end)
        replace(node, [...groups].map(([place, all]) => `${start}{ ${all.map(({ words }) => words).join(", ")} } from ${quote(node.moduleSpecifier)}${place}${quote(node.moduleSpecifier)}${end}`).join("\n"))
      }
    }
    // "@effect/platform/HttpClient" in any other text: an import of the module itself, import(), a mock
    each((node) => {
      if (!ts.isStringLiteralLike(node)) return
      const isStatement = (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent)) && node.parent.moduleSpecifier === node
      if (!isStatement && MERGED.test(node.text)) return ask(node, `${node.text} as text: version 4 has no such package`)
      const [, from, name] = /^(@effect\/[\w-]+|effect)\/(\w+)$/.exec(node.text) ?? []
      const moved = from && known(from, name)
      if (moved) replace(node, `${quote(node)}${moved.place}/${moved.name}${quote(node)}`)
      else if (from && MERGED.test(from)) ask(node, `${node.text}: this rule does not know where it is now`)
    })
  },

  // class A extends Context.Tag("a/A")<A, Shape>() {}  ->  class A extends Context.Service<A, Shape>()("a/A") {}
  services: ({ file, uses, replace, insert, remove, ask }) => {
    for (const { member, node } of uses("Context")) {
      const made = node.parent
      if (member.text === "GenericTag" && ts.isCallExpression(made) && made.expression === node) replace(member, "Service")
      if (member.text !== "Tag") continue
      if (ts.isQualifiedName(node)) {
        // In a type: Context.Tag.Service<typeof A> is Context.Service.Shape<typeof A> now
        replace(member, "Service")
        if (ts.isQualifiedName(made) && made.right.text === "Service") replace(made.right, "Shape")
        continue
      }
      const outer = made.parent
      const isClass = ts.isCallExpression(made) && made.expression === node && made.arguments.length === 1 &&
        ts.isCallExpression(outer) && outer.expression === made && outer.typeArguments && outer.arguments.length === 0
      if (!isClass) { ask(node, "Context.Tag in another form than Context.Tag(\"id\")<Self, Shape>()"); continue }
      replace(member, "Service")
      remove(member.end, made.end)
      insert(outer.end, file.text.slice(member.end, made.end))
    }
    for (const { member } of uses("Effect")) {
      if (member.text === "Service") ask(member, "Effect.Service is Context.Service: `effect` is `make`, and the layer and its dependencies are yours to write")
      if (member.text === "Tag") ask(member, "Effect.Tag is Context.Service, and A.method(...) is A.use((a) => a.method(...))")
    }
  },

  // Either is called Result, and so are its functions. `.left` and `.right` of a value need its type: take them from the error list
  either: ({ file, each, uses, importsOf, isHidden, replace, insert, ask }) => {
    for (const { local, name, statement } of importsOf("Either")) {
      const mentions = []
      let taken = false
      each((node) => {
        if (!ts.isIdentifier(node)) return
        if (node.text === "Result") taken = true
        if (node.text === local && node !== name && !isHidden(node)) mentions.push(node)
      })
      const heads = new Set(uses("Either").map((use) => use.head))
      const isName = (node) => (ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) || (ts.isQualifiedName(node.parent) && node.parent.right === node) || (ts.isPropertyAssignment(node.parent) && node.parent.name === node)
      const canRename = local === "Either" && !taken && mentions.every((node) => heads.has(node) || isName(node))
      if (ts.isNamespaceImport(name.parent)) {
        replace(statement.moduleSpecifier, statement.moduleSpecifier.getText(file).replace("effect/Either", "effect/Result"))
        if (canRename) replace(name, "Result")
      } else if (name.parent.propertyName) replace(name.parent.propertyName, "Result")
      else replace(name, canRename ? "Result" : "Result as Either")
      if (canRename) for (const head of heads) replace(head, "Result")
    }
    for (const { member, node } of uses("Either")) {
      if (Object.hasOwn(EITHER, member.text)) replace(member, EITHER[member.text])
      if (member.text === "getEquivalence") ask(member, "Result.makeEquivalence takes (success, failure), and no object")
      if (member.text !== "match" || !ts.isCallExpression(node.parent)) continue
      const given = node.parent.arguments.at(-1)
      for (const one of given && ts.isObjectLiteralExpression(given) ? given.properties : []) {
        const to = { onLeft: "onFailure", onRight: "onSuccess" }[one.name?.text]
        if (to && ts.isShorthandPropertyAssignment(one)) insert(one.getStart(file), `${to}: `)
        else if (to) replace(one.name, to)
      }
    }
  },

  // Schema.Union(a, b) -> Schema.Union([a, b]), and Tuple, Literal and TemplateLiteral alike.  Schema.Record({ key, value }) -> Schema.Record(key, value)
  schemas: ({ file, uses, replace, insert, remove, ask }) => {
    for (const { member, node } of uses("Schema")) {
      const call = node.parent
      if (!ts.isCallExpression(call) || call.expression !== node || call.arguments.length === 0) continue
      const [first, second] = call.arguments
      if (/^(Union|Tuple|Literal|TemplateLiteral|TemplateLiteralParser)$/.test(member.text)) {
        const isNull = (one) => one.kind === ts.SyntaxKind.NullKeyword
        if (member.text === "Tuple" && ts.isArrayLiteralExpression(first) && second) { ask(call, "a tuple with a rest: Schema.TupleWithRest"); continue }
        if (ts.isArrayLiteralExpression(first)) continue
        if (member.text === "Literal") {
          if (call.arguments.some(isNull)) { ask(call, "null is Schema.Null now, and Schema.NullOr around the others"); continue }
          if (!second && !ts.isSpreadElement(first)) continue
          replace(member, "Literals")
        } else if (!second && ts.isIdentifier(first)) { ask(call, "one name: a list that is right as it stands, or one member that needs [ ]?"); continue }
        // Right inside the brackets, so that line breaks, comments and a last comma stay where they are
        insert(call.arguments.pos, "[")
        insert(call.end - 1, "]")
      }
      if (member.text === "Record" && !second) {
        const [key, value] = ["key", "value"].map((name) => ts.isObjectLiteralExpression(first) && first.properties.find((one) => one.name?.text === name && (one.initializer || ts.isShorthandPropertyAssignment(one))))
        const [k, v] = [key, value].map((one) => one && (one.initializer ?? one.name))
        const gaps = k && v && k.end < v.pos ? [[first.getStart(file), k.getStart(file)], [k.end, v.getStart(file)], [v.end, first.end]] : undefined
        // Everything between the two goes away, so nothing may stand there that somebody wrote for a reader
        if (!gaps || first.properties.length !== 2 || gaps.some(([from, to]) => /\/[/*]/.test(file.text.slice(from, to)))) { ask(call, "Schema.Record(key, value): not in the usual form, by hand"); continue }
        remove(...gaps[0])
        remove(...gaps[1])
        insert(k.end, ", ")
        remove(...gaps[2])
      }
    }
  },

  names: ({ uses, replace }) => {
    for (const module of Object.keys(RENAMES)) {
      for (const { member } of uses(module)) if (Object.hasOwn(RENAMES[module], member.text)) replace(member, RENAMES[module][member.text])
    }
  },

  // Schema.Date -> Schema.DateFromString, and Schema.DateFromSelf -> Schema.Date, in one go
  swapped: ({ uses, replace, ask }) => {
    for (const { member } of uses("Schema")) {
      if (Object.hasOwn(SWAPPED, member.text)) replace(member, SWAPPED[member.text])
      else if (/FromSelf$|^(Option|Duration|Uint8Array|Redacted|Chunk|HashMap|HashSet|Map|ReadonlyMap|ReadonlySet)$/.test(member.text)) {
        ask(member, `Schema.${member.text}: look up what it is called now, and what its JSON looks like`)
      }
    }
  }
}

/** Rules that may run only once, on text of version 3: a second run would change what the first one wrote. apply.mjs leaves them out
 *  unless they are named, or --from-3 is given. Write down which files are done, and never run one over a file already in version 4's words. */
export const ONCE = new Set(["swapped"])

/** The names a declaration makes: `a`, or a, b and c in `{ a, x: [b, ...c] }`. */
const declared = (name) => ts.isIdentifier(name) ? [name.text] : (name.elements ?? []).flatMap((one) => one.name ? declared(one.name) : [])

/** Whether something around this name is called the same and hides the import: a parameter, a variable, a function or a class. */
const isHidden = (node) => {
  for (let at = node.parent; at; at = at.parent) {
    const own = [
      ...(at.parameters ?? []),
      ...(at.statements ?? []).flatMap((one) => one.declarationList?.declarations ?? (ts.isImportDeclaration(one) ? [] : [one])),
      ...(at.initializer?.declarations ?? []),
      ...(at.variableDeclaration ? [at.variableDeclaration] : [])
    ]
    if (own.some((one) => one.name && declared(one.name).includes(node.text))) return true
  }
  return false
}

let last = { text: undefined, name: undefined, file: undefined }
const parse = (text, name) => {
  if (last.text !== text || last.name !== name) last = { text, name, file: ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true) }
  return last.file
}

/** One pass of one rule: the edits it wants, and the places it leaves to a person. */
const pass = (rule, text, name) => {
  const file = parse(text, name)
  const [edits, questions] = [[], []]
  const each = (visit) => {
    const walk = (node) => { visit(node); ts.forEachChild(node, walk) }
    walk(file)
  }
  /** Where a module of Effect gets its name in this file: `import { Schema as S } from "effect"`, `import * as Schema from "effect/Schema"` */
  const importsOf = (module) => file.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
    const [from, named] = [statement.moduleSpecifier.text, statement.importClause?.namedBindings]
    if (named && ts.isNamespaceImport(named)) return from === `effect/${module}` ? [{ local: named.name.text, name: named.name, statement }] : []
    return from === "effect" && named ? named.elements.filter((one) => (one.propertyName ?? one.name).text === module).map((one) => ({ local: one.name.text, name: one.name, statement })) : []
  })
  /** Every `Schema.member` of that module in this file, in code and in types: head is the word Schema, member the word after it */
  const uses = (module) => {
    const locals = new Set(importsOf(module).map((one) => one.local))
    const found = []
    if (locals.size > 0) each((node) => {
      const [head, member] = ts.isPropertyAccessExpression(node) ? [node.expression, node.name] : ts.isQualifiedName(node) ? [node.left, node.right] : []
      if (head && ts.isIdentifier(head) && locals.has(head.text) && !isHidden(head)) found.push({ node, head, member })
    })
    return found
  }
  rule({
    file, each, uses, importsOf, isHidden,
    replace: (node, words) => { if (node.getText(file) !== words) edits.push([node.getStart(file), node.end, words]) },
    insert: (at, words) => edits.push([at, at, words]),
    remove: (from, to) => { if (from < to) edits.push([from, to, ""]) },
    ask: (node, question) => questions.push(`${name}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1}  ${question}`)
  })
  return { edits, questions }
}

/** What one rule makes of a text. It runs until it finds nothing more, so that a second run changes nothing; a once-only rule runs once. */
export const transform = (rule, text, name = "file.ts") => {
  for (let round = 0; round < 10; round++) {
    const { edits, questions } = pass(RULES[rule], text, name)
    if (edits.length === 0) return { text, questions }
    const broken = parse(text, name).parseDiagnostics.length
    // From the end of the file to its start: no edit moves another. An insertion at the same place as a removal comes after it
    let from = Number.POSITIVE_INFINITY
    for (const [start, end, words] of edits.sort((a, b) => b[0] - a[0] || b[1] - a[1])) {
      if (end > from) throw new Error(`${name}: ${rule} has two edits on the same words`)
      text = text.slice(0, start) + words + text.slice(end)
      from = start
    }
    if (parse(text, name).parseDiagnostics.length > broken) throw new Error(`${name}: what ${rule} wrote does not parse`)
    if (ONCE.has(rule)) return { text, questions }
  }
  throw new Error(`${name}: ${rule} is still changing it after ten rounds`)
}
