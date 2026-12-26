# skill-folders

A Claude Code mod that turns the flat skill list into folders. Claude sees one
line per folder, opens a folder when a request touches its subject, and then
loads the skill it needs. Skills stay installed where they are, so `/skill-name`
and skill updates work as before.

## Changing the folders

Edit [folders.json](folders.json). Each folder has a `description`, which is all
Claude sees until it opens the folder, so name the situations that should
trigger it. `skills` holds exact names, or a prefix ending in `*`. The first
folder that matches wins. Edits apply to new sessions.

- A skill in no folder stays in the main list.
- Keep skills Claude must never miss out of the folders.
- Subagents keep the flat list, as they may not have the tool that opens folders.
- If `folders.json` is broken, the flat list is used.

## Install

    claude plugin marketplace add ~/Work/skill-folders
    claude plugin install skill-folders@skill-folders

Turn it off with `claude plugin disable skill-folders@skill-folders`.

## Test

    claude plugin validate .
    claude plugin test .
