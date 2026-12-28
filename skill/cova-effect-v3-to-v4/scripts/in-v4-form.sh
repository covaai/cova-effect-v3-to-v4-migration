#!/bin/sh
# Makes one commit that holds what changed between two version 3 commits, with both sides written in version 4 form.
# Cherry-picked onto a version 4 branch, it conflicts only where somebody changed the same lines by hand.
#
#   sh in-v4-form.sh <old> <new> '<command that runs every codemod over the folder it stands in>'
#
#   main moved on:           <old> = the last commit of main that the branch holds, <new> = main now
#   an open branch, later:   <old> = the last version 3 commit of main, <new> = the branch, after it merged <old>
#
# The command runs in two scratch checkouts with no node_modules, so give it by its full path:
#   sh in-v4-form.sh abc123 main "node $PWD/migration/rules/apply.mjs --from-3"
# Your own checkout and your branches are not touched. The last line it prints is the new commit.
# KEEP=1 leaves the two scratch checkouts standing, to look at what the codemods made of each side.
set -eu
[ $# -eq 3 ] || { sed -n '2,13p' "$0" >&2; exit 64; }
old=$(git rev-parse --verify "$1^{commit}")
new=$(git rev-parse --verify "$2^{commit}")
git merge-base --is-ancestor "$old" "$new" || { echo "$1 is not contained in $2: merge it there first, on version 3" >&2; exit 65; }

scratch=$(mktemp -d)
if [ -n "${KEEP:-}" ]; then echo "kept: $scratch/old and $scratch/new" >&2
else trap 'git worktree remove --force "$scratch/old" 2>/dev/null || :; git worktree remove --force "$scratch/new" 2>/dev/null || :; rmdir "$scratch" 2>/dev/null || :' EXIT
fi

# prints the tree of a commit after the codemods ran over it
converted() {
  git worktree add --quiet --detach "$scratch/$1" "$2" >&2
  (cd "$scratch/$1" && sh -c "$3" >&2 && git add --all && git write-tree)
}
old_tree=$(converted old "$old" "$3")
new_tree=$(converted new "$new" "$3")

base=$(git commit-tree "$old_tree" -p "$old" -m "$1 in version 4 form")
change=$(git commit-tree "$new_tree" -p "$base" -m "What changed from $(git rev-parse --short "$old") to $(git rev-parse --short "$new"), in version 4 form")
git diff --shortstat "$base" "$change" >&2
cat >&2 <<TEXT

On the version 4 branch:
  git cherry-pick $change      settle what conflicts, in version 4's words
  git merge -s ours $new       records that these commits are in, and changes no file
then install, count the type errors again, and run the tests of what came in.
TEXT
echo "$change"
