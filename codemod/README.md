# A small codemod

A codemod is a script that rewrites code. This one shows how to write one in a single file. It does three things:

- It renames three functions of the `Effect` module.
- It adds `{ halfOpen: true }` to `Random.nextIntBetween`, which includes its upper end in version 4 without any type error.
- It lists each `Effect.fork`, `Effect.forkDaemon` and `DateTime.add` with a question, and leaves the code alone, because the answer depends on what the line is for.

```sh
npm install
node check.mjs                  # the test
node codemod.mjs src/a.ts       # rewrites the files you name, in place
```

| File | What it is |
|---|---|
| [`codemod.mjs`](codemod.mjs) | the codemod. It reads each file with TypeScript's parser, follows the file's own imports, and changes only the characters that differ. |
| [`check.mjs`](check.mjs) | the test: `before.txt` becomes `after.txt`, a second run changes nothing, and the places to read are listed |
| [`before.txt`](before.txt), [`after.txt`](after.txt) | the code before and after, with things in it that must stay |

To make it your own, change `RENAMES`, `QUESTIONS` and the two text files, and run `check.mjs` again. It needs TypeScript 6, because TypeScript 7 has no JavaScript interface. Commit your work before you run it: it writes over the files.

Section 5 of the [guide](../guide/README.md#5-write-a-codemod-for-what-comes-up-most) says what to give to a codemod and what not. [The skill](../skill/cova-effect-v3-to-v4/references/05-codemod-loop.md) has the whole loop. It also has a few more small starter rules with a runner: [`assets/rules/`](../skill/cova-effect-v3-to-v4/assets/rules/).
