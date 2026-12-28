// Runs an example on version 3 and on version 4, and compares what it prints with the .txt file beside it.
//   npm run pair -- 05          one example
//   npm run pair -- 05 14 25    several
//   npm run pair -- all         every one
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const here = import.meta.dirname
const wanted = process.argv.slice(2)
const stop = (line) => {
  console.log(line)
  process.exit(1)
}
if (wanted.length === 0) stop("Name an example by its number, such as 05, or write all.")
const names = fs.readdirSync(path.join(here, "v4"))
  .filter((file) => file.endsWith(".ts") && (wanted.includes("all") || wanted.some((start) => file.startsWith(start))))
  .sort()
if (names.length === 0) stop(`No example starts with ${wanted.join(" or ")}. README.md has the list.`)
if (!fs.existsSync(path.join(here, "v3/node_modules")) || !fs.existsSync(path.join(here, "v4/node_modules"))) stop("Run npm run setup first.")

let different = 0
for (const file of names) {
  console.log(`\n${file.replace(".ts", "")}`)
  for (const [version, title] of [["v3", "Effect 3.22.6"], ["v4", "Effect 4.2.2"]]) {
    const folder = path.join(here, version)
    const run = spawnSync(process.execPath, ["--import", "tsx", file], { cwd: folder, encoding: "utf8", env: { ...process.env, TZ: "UTC" }, timeout: 30_000 })
    const printed = run.stdout + run.stderr
    const same = run.status === 0 && printed === fs.readFileSync(path.join(folder, file.replace(".ts", ".txt")), "utf8")
    if (!same) different++
    console.log(`  ${title}${same ? "" : "   (not what the .txt file says)"}`)
    console.log(printed.trimEnd().replace(/^/gm, "    "))
  }
}
if (different > 0) console.log(`\n${different} printed something else than the .txt file says.`)
process.exit(different > 0 ? 1 : 0)
