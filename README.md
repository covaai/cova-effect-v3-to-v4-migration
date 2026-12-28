# Effect-TS v3 to v4 migration

A technical report explaining how we moved our TypeScript codebase from Effect-TS v3 to v4, as our contribution to [Effect](https://effect.website). It comes from the engineering team at [Cova](https://cova.ai), an AI platform for insurance, and it is for anybody who has the same move ahead.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/type-errors-dark.svg">
  <img src="assets/type-errors-light.svg" alt="Type errors left: none on version 3, 283,540 when we changed the version on 17 December, and zero on 22 December" width="100%">
</picture>

## How we went about it

Cova is 13.5 million lines of code, with a server written with Effect. We did the work in December 2026.

We planned the move, and tested the plan on a copy of the code for a day. The first codemods, which are scripts that rewrite code, changed 18,778 files in under four minutes and left 94,637 type errors. The trial confirmed most of our plan: codemods first, then more codemods for the most common errors, and a codemod that causes a new kind of error is taken back. It also added a step: a script compares old and new before a name is changed.

Then we did the move itself:

1. **We recorded the old behaviour.** 827 recordings hold what version 3 answered and what it wrote.
2. **We changed the version and counted.** The type checker printed 283,540 type errors in 13,921 files. The trial had fewer because 15 codemods had already run.
3. **We wrote codemods for the changes that have one right answer,** ran them over all the code and counted often. By the end we had more than 90.
4. **We did the rest case by case.** For the last 1,605 type errors, an AI agent read the code and decided what it should say. The count reached zero on the fifth night.
5. **We compared version 4 with the recordings.** Where they differed, we either put the code right or wrote the difference down with its reason.

When there are no type errors, the pieces fit together. That doesn't say whether they still do the same thing. One line shows the difference:

```ts
DateTime.add(midnight, { hours: 9 })
```

On the night Sydney's clocks go forward, version 3 answers nine o'clock and version 4 answers ten. Version 3 moves the clock on the wall, and version 4 counts hours that really pass. The type checker reports nothing, and only somebody who knows what the line is for can say which answer is right. Most of what we wrote down here is about such lines.

## What is in here

| | What it is |
|---|---|
| **[The report](report/How-we-moved-to-Effect-4.md)** | How we did it, how we checked it, and what we learned. Also [as a PDF](report/How-we-moved-to-Effect-4.pdf) |
| **[The full report](report/The-full-report.pdf)** | The same story in 30 pages, as a PDF: how the work was run, the faults the compiler missed, how we checked for them, and what the move means for security |
| **[The guide](guide/README.md)** | The move in ten steps, and 48 differences to look up by what you see, each with a fix |
| **[The examples](examples/README.md)** | 46 pairs of small files that show nearly all of them on both versions, with what they print |
| **[The codemod](codemod/README.md)** | One codemod in one file, with its test, to start your own from |
| **[The skill](skill/cova-effect-v3-to-v4/SKILL.md)** | The whole move as instructions for a coding agent, from planning to release |
| **[The page](index.html)** | The report, the chart and the best examples side by side. Download the file and open it in a browser |

## Where to begin

- **You are deciding whether to move:** read the report, then [section 1 of the guide](guide/README.md#1-decide-whether-and-when).
- **You are about to start:** read the guide from the top. It begins with the whole route.
- **The type errors are gone and something behaves differently:** look it up by what you see, in [section 11](guide/README.md#11-look-it-up-by-what-you-see).
- **You work with a coding agent:** give it the skill, and keep the guide beside it.

Effect's makers have their own [migration notes](https://github.com/Effect-TS/effect/blob/effect%404.2.2/MIGRATION.md). Read them first: they say what replaces what, and we don't repeat them. The guide, the examples, the codemod and the skill were written for Effect 3.22.6 and 4.2.2.

## Using this

Everything here is free to use under the [MIT licence](LICENSE), including in commercial work. If it helped you, we'd love a shout-out: link to this repo and mention the engineering team at [Cova](https://cova.ai).

The fonts inside `index.html` keep their own licence, the SIL Open Font License 1.1.

Thank you to everybody who makes Effect.
