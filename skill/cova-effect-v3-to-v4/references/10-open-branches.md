# Phase 10: the branches that are still open

**Ends when** every branch that was open is merged, moved or closed, and the build refuses version 3 code.

The day the move goes in, every open branch is written in the wrong version. Their owners were not part of this and have their own deadlines. So give them steps that need no knowledge of the move, tried on two real branches first, a small one and the largest.

**Tell them one thing above all: do not merge main yet.** A plain merge conflicts wherever the move changed a line. Where it does not conflict, it leaves version 3 code inside version 4, and nothing points at it.

Two kinds need nothing but an ordinary merge: a branch cut after the move, and one that changes no code.

## The steps for one branch

It is phase 8 the other way round. `<last3>` is the last version 3 commit of main, and `<tag>` the commit that still holds the codemods.

1. Branches that build on each other are put together first, on version 3. Otherwise the same conflicts are settled in each.
2. `git merge <last3>` on the branch. Both sides are version 3, so this is an ordinary merge. Run the tests: from here on, what breaks is from the move.
3. Get the rules, outside the branch: `git worktree add ../rules <tag>`, and install there, since the codemods need their parser.
4. Translate the branch, and put it on the new main:
   ```bash
   change=$(sh ../rules/migration/tools/in-v4-form.sh <last3> my-branch "node <full path>/rules/migration/rules/apply.mjs --from-3")
   git switch -c my-branch-v4 main
   git cherry-pick $change
   git merge -s ours my-branch      # keeps the branch's own history attached
   ```
5. Settle the conflicts in version 4's words. If your code had moved to another file, version 4's change to the old place has to be made in the new one, and git will not say so.
6. Install, then type-check. Never skip this because the codemods were happy: they read words, not types.
7. Run `inventory.mjs --old`, read the places the codemods listed for a person, and look up the names in your own diff in the list of traps.
8. Run the branch's tests. A test that is red has a stand-in in version 3's form, or it has found something. Recordings are made again from version 4, never merged, and their diff should show your change and nothing else.
9. Check that nothing was lost. The files your branch changed, and by how many lines, before and after:
   ```bash
   git diff --numstat <last3>...my-branch > before.txt
   git diff --numstat main...my-branch-v4 > after.txt
   diff before.txt after.txt
   ```
   A few lines of difference are normal. A file that is missing, or far off, is to be opened.

From then on, the branch merges main like any other.

## Keep version 3 code out

People go on writing what they are used to, and so do agents that learned version 3. For some months, keep:

- a check in the build that fails on version 3's names and packages: `inventory.mjs --old`, or a lint rule for the imports
- the traps in the team's review notes, since those names compile
- the notes for agents point to `node_modules/effect/AGENTS.md`, which comes with the package and is written for the installed version

## What helped us most here

We tried the steps on one large open branch before the move had gone in. A few conflicts were settled by hand, and the rest came out of the script. The owner's work was not done a second time, and what was unclear in the steps was put right before anybody else needed them.
