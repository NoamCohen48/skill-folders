import { expect, test } from 'claude-code/testing'

import { groupListing, parseFolders } from '../hooks/folders'

const folders = parseFolders(
  JSON.stringify({
    motion: { description: 'Things that move.', skills: ['animate', 'gest*'] },
    documents: { description: 'Files.', skills: ['anthropic-skills:pdf'] },
  }),
)
const LISTING = [
  'The following skills are available:',
  '',
  '- animate: Build an anim…',
  '- droidforge: Get a device.',
  '- gestures: Drag.',
  'More about dragging.',
  '- multi: First.',
  'TRIGGER when asked.',
  '- anthropic-skills:pdf: PDFs.',
  '',
  'This list is shortened to save room.',
].join('\n')

test('foldered skills leave the list, all else stays', () => {
  const { text, inside } = groupListing(LISTING, folders, 'open')
  expect(text.includes('- animate:')).toBe(false)
  expect(text.includes('More about dragging.')).toBe(false)
  expect(text.includes('anthropic-skills:pdf')).toBe(false)
  expect(text.includes('- droidforge: Get a device.')).toBe(true)
  expect(text.includes('- multi: First.\nTRIGGER when asked.')).toBe(true)
  expect(text.includes('- motion/ (2 skills): Things that move.')).toBe(true)
  expect(text.endsWith('This list is shortened to save room.')).toBe(true)
  expect([...inside.values()].flat().map(s => s.name).join()).toBe('animate,gestures,anthropic-skills:pdf')
})

test('a listing with nothing to group is untouched', () => {
  const only = '- droidforge: Get a device.'
  expect(groupListing(only, folders, 'open').text).toBe(only)
})

test('a broken config says what is wrong', () => {
  let said = ''
  try {
    parseFolders('{"x":{"skills":[]}}')
  } catch (error) {
    said = String(error)
  }
  expect(said.includes('folder "x" needs a description')).toBe(true)
})
