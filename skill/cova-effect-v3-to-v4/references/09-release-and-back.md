# Phase 9: the release, and the way back

**Ends when** production has run on version 4 for as long as you agreed on beforehand, the way back has been closed on purpose, and `migration/` is out of the tree.

## Before it goes in

- Last round of phase 8, with main standing still.
- `done.mjs` at that commit. Mends that come afterwards need the tests of what they touch, not the whole list again.
- The pull request says what people will notice, the list of differences, what was not checked, and how to go back. Nobody can read thousands of files. Say how it was reviewed: every rule, a sample of what each did, and all of the hand work.
- Put a tag on the last commit that holds the codemods, before you delete them. Phase 10 needs them, and so may you.

Freeze the merge, and not the proof. Get the move into main as soon as the checks that hold up the merge are met (phase 2), and let the others hold the release. Everybody else can work on version 4 from then on.

A pull request this large has a trap of its own: checks that choose their work by file path may be skipped without a word, since GitHub lists only the first 3,000 files of a pull request. Start those by hand.

## In what order things go out

Write down who talks to whom, and which pairs of old and new will meet (phase 7, step 5). Usually the server and its web client go together, and pages that were open are told to refresh. Other services and apps that you cannot update the same day have to be understood by the new server, or go first.

Let staging run on it for a day or more, with real work: scheduled jobs, queues, long connections, a restart in the middle of something.

Give it a release of its own. When something looks odd, there is then one possible cause.

## What to watch

- **Alerts and dashboards that look for a name.** Version 4 calls several of its own errors, spans and metrics something else. The HTTP client's span is called `GET` now, not `http.client GET`, an answer of 4xx or 5xx ends it as failed, and it no longer holds the headers. The server's is `GET` too, and only a 5xx ends it as failed ([44](../../../examples/v4/44-span-names.ts)). An alert on the old name never fires again, and that looks like good news. One that counts failed spans goes off more often. Search alerts, dashboards, saved queries and stored rows for names that the library gives, put each on the release list with an owner, and set off each alert on purpose.
- **What an error prints.** An error of the HTTP client holds the request it was made for. Effect hides the headers on its list of redacted names. Put the names of your own sign-in headers on it, and test it with a marked secret.
- Error counts by kind, against the day before. Memory, open database connections, the age of the oldest job in each queue, how long a restart takes.
- What happens once a day, a week or a month, and around a change of the clocks. Put these dates in a calendar.

## The way back

Decide before the release what would make you go back, and who says so. Going back means running the last version 3 build again. For that:

- Version 3 can read what version 4 has stored by then (phase 7, step 4). If some kind of record cannot be read, know which, and have the script that puts it right.
- Database changes of this release work with both versions. What only suits version 4 comes later.
- The last version 3 build is kept, and starting it has been tried on staging.
- Main holds still, or its new changes are ones you can lose for a day.

After some weeks these conditions no longer hold. Close it on purpose: write down the date, and from then on go forward only.

## Clean up

Take `migration/` out, and version 3's checkout, packages and branches. The recordings stay where they are, beside the tests: they are now the tests of what you promise to others. Update the notes that people and agents read before writing code here, since these still teach version 3. The list "faults of before" becomes ordinary work.
