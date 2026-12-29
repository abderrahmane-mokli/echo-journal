import { analyzeResponse, pickPrompt, synthesize, type Turn, type UsedPrompt } from './engine/socraticEngine'
import { pillars, type Pillar } from './engine/promptBank'
import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export type SessionMode = 'morning' | 'evening' | 'quick'
export type Entry = ReturnType<typeof synthesize> & { id: string; date: string; turns: Turn[] }
export type Draft = { mode: SessionMode; prompt: { id: string; text: string }; route: Turn['mode']; turns: Turn[]; answer: string }
export type Store = { version: 1; entries: Entry[]; used: UsedPrompt[]; draft: Draft }
const key = 'echo-journal-v1'
export const id = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
export function newDraft(mode: SessionMode, used: UsedPrompt[], now: number): Draft {
  return { mode, prompt: pickPrompt(mode, used, now), route: 'opening', turns: [], answer: '' }
}
export function initialStore(): Store {
  const now = Date.now()
  const draft = newDraft('quick', [], now)
  return { version: 1, entries: [], used: [{ id: draft.prompt.id, at: now }], draft }
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const validPillar = (v: unknown): v is Pillar => typeof v === 'string' && pillars.some(p => p === v)
function validTurn(v: unknown): v is Turn {
  return record(v) && typeof v.prompt === 'string' && typeof v.promptId === 'string' &&
    typeof v.answer === 'string' && ['opening','vertical','horizontal'].includes(String(v.mode)) &&
    (v.pillar === undefined || validPillar(v.pillar))
}
function validEntry(v: unknown): v is Entry {
  return record(v) && typeof v.id === 'string' && typeof v.date === 'string' &&
    Number.isFinite(Date.parse(v.date)) && typeof v.core === 'string' &&
    Array.isArray(v.pillars) && v.pillars.every(validPillar) &&
    Array.isArray(v.mood) && v.mood.every(m => typeof m === 'string') &&
    Array.isArray(v.turns) && v.turns.every(validTurn)
}
export function parseStore(v: unknown): Store {
  if (!record(v) || v.version !== 1 || !Array.isArray(v.entries) || !v.entries.every(validEntry) ||
    !Array.isArray(v.used) || !v.used.every(u => record(u) && typeof u.id === 'string' && Number.isFinite(u.at)) ||
    !record(v.draft)) throw new Error('This is not a valid Echo backup.')
  const d = v.draft
  if (!['morning','evening','quick'].includes(String(d.mode)) || !record(d.prompt) ||
    typeof d.prompt.id !== 'string' || typeof d.prompt.text !== 'string' ||
    !['opening','vertical','horizontal'].includes(String(d.route)) ||
    !Array.isArray(d.turns) || !d.turns.every(validTurn) || typeof d.answer !== 'string')
    throw new Error('This backup has an invalid draft.')
  return v as Store
}
export function loadStore(): Store {
  const raw = localStorage.getItem(key)
  return raw ? parseStore(JSON.parse(raw)) : initialStore()
}
export function saveStore(store: Store) { localStorage.setItem(key, JSON.stringify(store)) }
export function makeEntry(turns: Turn[]): Entry {
  return { id: id(), date: new Date().toISOString(), turns, ...synthesize(turns) }
}
export function turnFor(draft: Draft): Turn {
  return { prompt: draft.prompt.text, promptId: draft.prompt.id, answer: draft.answer.trim(),
    mode: draft.route, pillar: analyzeResponse(draft.answer).pillar }
}
export function markdown(store: Store): string {
  const entries = store.entries.map(e => `## ${new Date(e.date).toLocaleDateString()}\n\n**Core thought:** ${e.core}\n\n` +
    e.turns.map(t => `### ${t.prompt}\n\n${t.answer}`).join('\n\n')).join('\n\n---\n\n')
  return `# Echo journal\n\n${entries}\n\n<!-- ECHO_BACKUP\n${JSON.stringify(store)}\nECHO_BACKUP -->\n`
}
export function readBackup(text: string): Store {
  const embedded = text.match(/<!-- ECHO_BACKUP\n([\s\S]*?)\nECHO_BACKUP -->/)
  return parseStore(JSON.parse(embedded ? embedded[1] : text))
}
export async function download(name: string, content: string, type: string) {
  if (Capacitor.isNativePlatform()) {
    try {
      const file = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 })
      await Share.share({ title: 'Export Echo journal', files: [file.uri] })
    } catch { window.alert('Could not share the export. Please try again.') }
    return
  }
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
