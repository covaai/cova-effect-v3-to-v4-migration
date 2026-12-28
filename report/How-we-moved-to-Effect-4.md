# How We Moved Cova: from Effect 3 to Effect 4

We tried the move on a copy of the code first. Then codemods, scripts that rewrite code, made the changes that have one right answer. We made the others case by case, and checked that Cova still does the same.

28 December 2026

[cova.ai](https://cova.ai)

---

Cova is an AI platform for insurance. It is 13.5 million lines of code,[^size] and its server is written with Effect, an open-source library for the programming language TypeScript. In December 2026 we moved our code from version 3 of Effect to version 4 [[1]](https://effect.website/blog/releases/effect/40). The move went into our main line of code on 27 December, with a follow-up the day after. We moved because the makers of Effect now build new features only for version 4 [[2]](https://effect.website/blog/releases/effect/40-beta), and have said in writing that they will support it until at least September 2029 [[1]](https://effect.website/blog/releases/effect/40).

We planned the move, and tried it on a copy first. Then we changed the version, and a program called the type checker listed what no longer fitted. It printed 283,540 type errors. For the changes with one right answer we wrote codemods: scripts that rewrite code. We ran them over all the code and counted again. We did the last 1,605 case by case: an AI agent read the code and decided what it should say. Then we checked that Cova still did the same.

![The move in dates. 8 to 16 December: the plan, a trial, and recordings of version 3. 17 December: the version is changed. 22 December: the count of type errors reaches zero. 22 to 27 December: the last tests, and the last comparisons with the recordings. 27 December: the move goes into our main line of code. 28 December: a follow-up.](the-move-in-dates.png)

*Figure 1: The move, from the plan to the follow-up.*

## 1 We planned first, and tried the move on a copy

We planned the move between 8 and 16 December, and counted what we use of Effect: 1,631 functions, types and values, in about 25,000 files. Effect's makers list what replaces what [[3]](https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/v3-to-v4.md), and for most of the 1,631 a script of ours compared old and new.

On 9 December we tried the move on a copy of the code, to test the plan. Four of the five answers in Table 1.1 confirmed it, and the fifth added a step.

| What we asked | What we measured | What it meant for the plan |
|---|---|---|
| Can codemods run over all our code? | They changed 18,778 files in under four minutes, and no more when run again. | It holds: codemods first, and the rest case by case. |
| What is left after a first run? | 94,637 type errors. In the product itself, 348 of 4,926 kinds of message made up 83 percent. | It holds: codemods for the most common kinds next. |
| Is one more codemod worth it? | Ten more left 70,958. One of the ten removed 239 errors and caused 390 of a new kind. | It holds: a codemod that causes a new kind of error is taken back. |
| How do we take in others' changes? | Two days of them clashed with ours in 276 files. With the codemods run first, in 5. Little had been done case by case yet. | It holds: always run the codemods over those changes first. |
| Is the name all that changed? | Of 279 new names, 86 must also be used in another way. | New: compare old and new by script before a name is changed. |

**Table 1.1:** What we tried on 9 December. The 94,637 errors are fewer than the 283,540 in section 2, because 15 codemods had already run.

Before the first change we wrote down the rules:

- **One pull request.** The whole move goes in as one set of changes. Until it does, we can stop, and Cova stays as it was.
- **No silent differences.** What version 4 does differently is listed, with the reason.
- **What finished means.** We wrote it down as checks that a script can run.
- **Every decision is written down,** and so is the reason for it.

We took two more rules from Bun, a tool that runs JavaScript programs, whose makers had moved it to another programming language [[4]](https://bun.com/blog/bun-in-rust): the errors are the list of work, and whoever writes code does not review it.

Before we changed the version, we recorded the answers of version 3 (section 5), and made the first changes, those that it already allowed.

## 2 The type checker gave us the list of work

A type checker reads code without running it, and reports places where two pieces do not fit, such as a call to something that is gone. On version 3 it reported nothing.

On the evening of 17 December we changed the version and ran it again. It printed 283,540 type errors, in 13,921 files. Then we repeated four steps:

1. **Choose the next change.** The planning had given us a list of 41 codemods. The type errors showed us most of what was still missing.
2. **Write a codemod for it.** It changed the old form, and listed the places in doubt.
3. **Test it and run it.** It first had to get a set of examples right. Then it ran over all the code, and a reviewer who had not written it read a sample of its changes.
4. **Count again** after every few codemods, and choose what comes next.

## 3 Codemods changed four in five files we touched

Here is a change that a codemod can make. `catchAll` says what to do when something fails. In version 4 it is called `catch`, and does the same.

``` ts
// before
const client = findClient(id).pipe(Effect.catchAll(showNotFound))

// after
const client = findClient(id).pipe(Effect.catch(showNotFound))
```

One run of the codemod for renamed functions like this one changed 3,921 files. By the end we had more than 90 codemods. The move changed 26,108 files, our tests among them, and codemods changed 21,528 of those. In 10,550 they did all the work, and in the others a part of it. Figure 3.1 shows the type errors from the first count to zero.

![Two line charts of the number of type errors. The first covers the whole move. There are none until the evening of 17 December, when the version is changed and the count jumps to 283,540. It falls to 84,839 by the evening of 18 December, to 16,621 early on 21 December, and to 0 just after midnight on 22 December. Two bars below show that codemods ran from the night of 17 December to 9:36 pm on 21 December, and that work case by case ran from early on 18 December to the end. The second chart shows the last evening on a larger scale: 16,618 errors at 5:05 pm, 5,926 at 5:50 pm after one run of two codemods, 1,605 at 9:36 pm when the codemods for these errors had ended, and then case by case to 0 at 12:07 am.](how-the-errors-fell.png)

*Figure 3.1: The number of type errors, from the change of version to zero. Six codemods had run before, on version 3. During most of the two longest flat stretches, no work was done.*

One cause can give thousands of type errors. On 21 December one run of two codemods made 1,165 small changes, and 10,692 type errors were gone.

The work case by case did not wait for the codemods to finish. It began on the first night, with the parts that the rest of the code depends on, because one error there causes many others. The two went on side by side until 9:36 pm on 21 December, when the last codemod for these type errors had run. There were 1,605 left, in 407 files.

## 4 The rest needed judgement

The last 1,605 type errors were split into 16 parts, with no file in two of them, so that all could be worked on at once. The count reached zero on the fifth night. Our tests are counted apart, and there the work went on.

When there are no type errors, the pieces fit together. That does not tell us whether they still do the same thing.

Here is an example. The first line below works out when an office opens, and it passes the type checker on both versions. Version 3 moved the clock on the wall forward by nine hours. Version 4 counts nine hours that really pass. In Sydney the clocks skip an hour on the first Sunday in October, so on that day version 4 gives ten o'clock.

``` ts
// before: the office opens nine hours after midnight
const opens = DateTime.add(midnight, { hours: 9 })

// after: the office opens at nine o'clock
const opens = DateTime.setParts(midnight, { hour: 9 })
```

No codemod can know what such a line was meant to say. "Nine hours later" is right for a reminder, and "at nine o'clock" is right for an office. So we also went through the functions of Effect that had kept their names, and checked whether each still did the same.

## 5 How we checked that it still does the same

**Recorded answers.** Before we changed the version, we recorded what version 3 answers to Cova's own screens and to other systems, and what Cova's assistant, the AI that people chat with in Cova, sends to its AI model, and how it writes values such as dates. There are 827 of these recordings. We then put the same requests to version 4 and compared the answers. Where version 4 answered differently, we either put the code right or wrote the difference down with its reason.

**Tests.** A test runs a piece of Cova and checks the result. When the move was finished, 19,739 of our 21,715 test files had passed on version 4 the last time they ran, though not all of them on the last version of the code. The rest had not, most of them because they need a database or a browser with somebody signed in.

**Saved records.** The new version has to read what the old one saved. We gave both versions the same saved records from our own development data, and version 4 read them as version 3 did. It also has to work the other way, in case we ever need to go back. So we gave version 3 a set of 38 records that version 4 had saved, and it read them all.

**The assistant.** An AI model words its answers differently each time, so we compared what Cova's assistant did. We held the same five conversations with it on both versions. On each it took the same 25 steps, in the same order and with the same outcome.

## 6 Cova kept changing while we worked

The rest of Cova kept changing while we worked, all of it on version 3. Six times we took those changes in. Each time we ran the codemods over those changes first, and only then put the two together. The first time brought eight days of changes, and 590 files where both sides had changed something had to be settled case by case. The last time brought a few hours of changes, and there was nothing to settle.

## 7 What we learned

- **We tried the plan on a copy before we trusted it.** One day of trials confirmed most of it, and showed what was missing.
- **We recorded the old version before we touched it.** That gave us a comparison.
- **We counted often.** The count showed what worked and what to do next.
- **We started on the old version.** Six codemods made changes that version 3 already allowed, so we could run them and test the result before the version changed.
- **Reviews were done by a reviewer who had not written the code.**

We would do one thing differently, and advise it to anyone with this move ahead: take in the changes from the rest of the code every day or two. We waited eight days.

The steps in detail are in our guide for engineers, [Moving from Effect 3 to Effect 4: a guide](../guide/README.md).

## Notes

**How we counted.** A type error here is one line that the type checker prints, and one mistake can print several. The checker runs over two programs that share code, Cova itself and the code that supports its tests, so it prints some lines twice. Of the 283,540, 104,485 are such repeats, and 179,055 are different. Every count in this report was taken in the same way. Left out are warnings, the tests themselves, and a further check that some parts of our code get on their own. A codemod here is one rule for one kind of change. The files were counted when the move was finished. Times are Brisbane time. The examples were written for this report. Sources were read in December 2026.

[^size]: Counted on 28 December 2026: TypeScript, JavaScript, SQL, Python, style sheets and configuration. Tests are in, and so are 0.3 million lines of Python libraries that we keep with our own code. Copies of other libraries are out.

## References

1. Effect, Effect 4.0, 30 September 2026. https://effect.website/blog/releases/effect/40

2. Effect, Effect v4 Beta, 18 February 2026. https://effect.website/blog/releases/effect/40-beta

3. Effect, v3 to v4 Migration Reference, at version 4.2.2. https://github.com/Effect-TS/effect/blob/effect%404.2.2/migration/v3-to-v4.md

4. Bun, Rewriting Bun in Rust, 2026. https://bun.com/blog/bun-in-rust
