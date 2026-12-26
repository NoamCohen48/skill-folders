export type Folder = { name: string; description: string; skills: string[] }
export type Skill = { name: string; description: string }

/** Reads folders.json, throwing a message that names what is wrong. */
export function parseFolders(json: string): Folder[] {
  const raw: unknown = JSON.parse(json)
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('folders.json must be an object of folders')
  }
  return Object.entries(raw).map(([name, value]) => {
    const { description, skills } = (value ?? {}) as Partial<Folder>
    if (typeof description !== 'string' || description.trim() === '') {
      throw new Error(`folder "${name}" needs a description`)
    }
    if (!Array.isArray(skills) || !skills.every(s => typeof s === 'string')) {
      throw new Error(`folder "${name}" needs a list of skill names`)
    }
    return { name, description: description.trim(), skills }
  })
}

/** A pattern is a skill's name, or a prefix ending in `*`. */
const matches = (pattern: string, name: string) =>
  pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : pattern === name

/** The first folder that names the skill. */
export const folderOf = (folders: Folder[], skill: string) =>
  folders.find(f => f.skills.some(p => matches(p, skill)))

const ENTRY = /^- ([\w./-]+(?::[\w./-]+)*)(?:: |:?$)/

/**
 * Replaces the listing's foldered skills with one line per folder.
 * Whatever is not recognised stays in the text, so a change of the engine's
 * format shows too much and never hides a skill.
 */
export function groupListing(text: string, folders: Folder[], toolName: string) {
  const head: string[] = []
  const entries: { name: string; lines: string[] }[] = []
  for (const line of text.split('\n')) {
    const name = ENTRY.exec(line)?.[1]
    if (name !== undefined) entries.push({ name, lines: [line] })
    else (entries.at(-1)?.lines ?? head).push(line)
  }

  // The engine's closing note follows the last skill after a blank line.
  const last = entries.at(-1)
  const gap = last?.lines.lastIndexOf('') ?? -1
  const tail = last && gap >= 0 ? last.lines.splice(gap) : []

  const inside = new Map<Folder, Skill[]>()
  const kept: string[] = []
  for (const { name, lines } of entries) {
    const folder = folderOf(folders, name)
    if (!folder) {
      kept.push(...lines)
      continue
    }
    const description = lines.join('\n').slice(`- ${name}: `.length)
    inside.set(folder, [...(inside.get(folder) ?? []), { name, description }])
  }
  if (inside.size === 0) return { text, inside }

  const block = [
    `Skill folders. More skills are grouped into the folders below and are not listed one by one. When a request touches a folder's subject, call ${toolName} with the folder's name BEFORE starting the work, then load the skill that fits with the Skill tool, by the exact name shown there.`,
    '',
    ...[...inside].map(
      ([f, skills]) => `- ${f.name}/ (${skills.length} ${skills.length === 1 ? 'skill' : 'skills'}): ${f.description}`,
    ),
  ]
  const parts = [...head, ...kept, '', ...block, ...tail]
  return { text: parts.join('\n'), inside }
}

/** What opening a folder answers. */
export const renderFolder = (folder: Folder, skills: Skill[]) =>
  [
    `Skills in ${folder.name}/. Load the best match with the Skill tool, using its exact name:`,
    '',
    ...skills.map(s => `- ${s.name}: ${s.description}`),
  ].join('\n')
