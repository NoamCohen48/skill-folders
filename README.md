# skill-folders

A Claude Code mod that turns the flat skill list into folders. Claude sees one
line per folder, opens a folder when a request touches its subject, and then
loads the skill it needs. Skills stay installed where they are, so `/skill-name`
and skill updates work as before.

## Install

Clone it, so you can edit the folders and keep your changes:

    git clone https://github.com/NoamCohen48/skill-folders.git
    cd skill-folders

Edit `folders.json` as described below, then install from the clone:

    claude plugin marketplace add "$PWD"
    claude plugin install skill-folders@skill-folders

Claude Code reads the mod from that folder, so keep the clone where it is.

To try it with my folders first, use `NoamCohen48/skill-folders` in place of
`"$PWD"`. That installs a copy, which isn't the place to make edits.

Turn it off with `claude plugin disable skill-folders@skill-folders`.

## Changing the folders

[folders.json](folders.json) is set up for my own skills. Replace its folders
with ones for yours: run `/skills` in Claude Code to see the names you have.
Skills it names that you don't have are ignored.

Each folder has a `description`, which is all
Claude sees until it opens the folder, so name the situations that should
trigger it. `skills` holds exact names, or a prefix ending in `*`. The first
folder that matches wins. Edits apply to new sessions.

- A skill in no folder stays in the main list.
- Keep skills Claude must never miss out of the folders.
- Subagents keep the flat list, as they may not have the tool that opens folders.
- If `folders.json` is broken, the flat list is used.

## Test

    claude plugin validate .
    claude plugin test .

## License

[MIT](LICENSE)
