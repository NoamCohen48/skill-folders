import type { EngineInterface, Register } from 'claude-code'

import { folderOf, groupListing, parseFolders, renderFolder } from './folders'
import type { Skill } from './folders'

const TOOL = 'mcp__skill-folders__open_skill_folder'

const readFolders = async ($: EngineInterface) =>
  parseFolders(await $.fs.read(`${$.plugin.root}/folders.json`))

export const register: Register = on => {
  // The skills the listing moved into folders, with the listing's own words.
  const moved = new Map<string, Skill>()

  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'open_skill_folder',
      title: 'Open skill folder',
      description:
        'Lists the skills inside one of the skill folders named in the skill listing, with their full descriptions. Then load the one that fits with the Skill tool.',
      inputSchema: {
        type: 'object',
        properties: {
          folder: { type: 'string', description: "The folder's name, such as ui-design" },
        },
        required: ['folder'],
      },
      isDeferred: false,
      isReadOnly: true,
      isConcurrencySafe: true,
    })
    return next(e)
  })

  on('prompt.attachment', { type: 'skill_listing' }, async ($, e, next) => {
    // A subagent may not have the tool, so it keeps the flat list.
    if (e.agentId !== undefined) return next(e)
    const tools = await $.tool.list()
    if (!tools.some(t => t.name === TOOL)) return next(e)

    let folders
    try {
      folders = await readFolders($)
    } catch (error) {
      $.ui.toast(`skill-folders is off: ${error instanceof Error ? error.message : String(error)}`)
      return next(e)
    }
    const grouped = groupListing(e.text, folders, TOOL)
    for (const skills of grouped.inside.values()) {
      for (const skill of skills) moved.set(skill.name, skill)
    }
    return next({ ...e, text: grouped.text })
  })

  // Answered here, ahead of the permission check: it only reads skill names.
  on('tool.call', { tool: TOOL }, async ($, e) => {
    const folders = await readFolders($)
    const wanted = String((e as { folder?: unknown }).folder ?? '').replace(/\/$/, '')
    const folder = folders.find(f => f.name === wanted)
    if (!folder) {
      return { deny: `No skill folder "${wanted}". Folders: ${folders.map(f => f.name).join(', ')}` }
    }

    // The listing cuts long descriptions; the commands carry them whole.
    // A skill synced from claude.ai is listed with a prefix its command lacks.
    const commands = new Map((await $.command.list()).map(c => [c.name, c.description]))
    const full = (name: string) =>
      commands.get(name) ??
      (name.startsWith('anthropic-skills:') ? commands.get(name.slice('anthropic-skills:'.length)) : undefined)

    // After a resume the stored listing is reused and `moved` is empty.
    const known: Skill[] = moved.size > 0
      ? [...moved.values()]
      : [
          ...[...commands].map(([name, description]) => ({ name, description })),
          ...folder.skills
            .filter(name => name.startsWith('anthropic-skills:') && full(name) !== undefined && !commands.has(name))
            .map(name => ({ name, description: '' })),
        ]
    const skills = known
      .filter(s => folderOf(folders, s.name) === folder)
      .map(s => {
        // A built-in skill's command has a shorter text than its listing.
        const whole = full(s.name) ?? ''
        return { name: s.name, description: whole.length > s.description.length ? whole : s.description }
      })

    const text = renderFolder(folder, skills)
    return { result: text, content: [{ type: 'text', text }] }
  })
}
