import { pillars, promptBank, type Pillar, type Prompt } from './promptBank'

const vocabulary: Record<Pillar, string[]> = {
  'Energy & Body': ['sleep','tired','workout','health','eat','gym','rest','energy','body'],
  'Work & Craft': ['code','project','job','meeting','build','deadline','money','work'],
  'People & Friction': ['friend','family','team','said','partner','alone','talk','colleague'],
  'Mindset & Fear': ['worry','overthinking','fear','doubt','focus','habit','anxious','avoiding'],
  'Wins & Gratitude': ['happy','proud','finished','grateful','win','good','excited'],
  'Tomorrow & Action': ['tomorrow','plan','next','need to','goal','start']
}
const hedges = ['kind of','sort of','maybe','fine','busy','weird','stuff','idk','tired','okay']
const absolutes = ['always','never','everyone','nobody','have to','must','ruined','impossible']
const emotions = ['anxious','stressed','frustrated','angry','excited','proud','drained','stuck','avoiding','afraid']
const contains = (text: string, word: string) => new RegExp('\\b' + word + '\\b', 'i').test(text)
export type Analysis = {
  count: number; length: 'short' | 'medium' | 'long'; hedge?: string; absolute?: string;
  emotion?: string; slot?: { kind: string; phrase: string }; pillar?: Pillar
}
export type Turn = { prompt: string; promptId: string; answer: string; pillar?: Pillar; mode: 'opening' | 'vertical' | 'horizontal' }
export type UsedPrompt = { id: string; at: number }
export function analyzeResponse(text: string, _sessionHistory: Turn[] = []): Analysis {
  const count = text.trim().match(/\S+/g)?.length ?? 0
  const ranked = pillars.map(pillar => ({ pillar, score: vocabulary[pillar].filter(w => contains(text, w)).length }))
    .sort((a, b) => b.score - a.score)
  const match = text.match(/\b(I kept|I avoided|I want to|I(?:'|’)m worried about|because|feeling)\s+([^.!?;\n]{2,100})/i)
  return {
    count, length: count < 12 ? 'short' : count <= 45 ? 'medium' : 'long',
    hedge: hedges.find(w => contains(text, w)), absolute: absolutes.find(w => contains(text, w)),
    emotion: emotions.find(w => contains(text, w)),
    slot: match ? { kind: match[1], phrase: match[2].trim().replace(/,$/, '') } : undefined,
    pillar: ranked[0].score ? ranked[0].pillar : undefined
  }
}
const fortnight = 14 * 24 * 60 * 60 * 1000
const dynamic: Record<string, string[]> = {
  short: ['That’s brief. What’s one specific detail you could add?', 'What happened in the moment you’re describing?',
    'Can you give that thought one more sentence?', 'What would a concrete example be?', 'What detail would help someone picture it?', 'What else was happening around that moment?'],
  hedge: ['What does “{x}” look like in a concrete moment?', 'Can you put “{x}” into more specific words?',
    'What would you notice if “{x}” happened again?', 'Which detail makes you say “{x}”?', 'How would you explain “{x}” to a friend?', 'What is behind the word “{x}” here?'],
  absolute: ['You used “{x}”. Can you remember a recent exception?', 'When has “{x}” been less true?',
    'What evidence supports “{x}”?', 'How certain are you about “{x}”?', 'Is there a moment that challenges “{x}”?', 'How might you soften the claim “{x}”?'],
  emotion: ['What happened just before you felt {x}?', 'What might be underneath feeling {x}?',
    'What makes feeling {x} stronger?', 'When did feeling {x} first show up?', 'What did you need while feeling {x}?', 'What does feeling {x} seem to be responding to?'],
  slot: ['You mentioned “{x}”. What feels most important about that?', 'What keeps bringing you back to “{x}”?',
    'What would change if “{x}” were different?', 'What is difficult about “{x}”?', 'What would a small step around “{x}” look like?', 'What do you need to understand about “{x}”?']
}
function dynamicPrompt(kind: string, x: string, used: UsedPrompt[], now: number) {
  const options = dynamic[kind].map((text, i) => ({ id: `dynamic:${kind}:${i}`, text: text.replace('{x}', x) }))
  const recent = new Set(used.filter(u => now - u.at < fortnight).map(u => u.id))
  return options.find(p => !recent.has(p.id)) ?? [...options].sort((a, b) =>
    (used.filter(u => u.id === a.id).at(-1)?.at ?? 0) - (used.filter(u => u.id === b.id).at(-1)?.at ?? 0))[0]
}
export function pickPrompt(group: string, used: UsedPrompt[], now: number, seed = 0): Prompt {
  const pool = promptBank.filter(p => p.group === group)
  if (!pool.length) throw new Error('Unknown prompt group')
  const recent = new Set(used.filter(p => now - p.at < fortnight).map(p => p.id))
  const available = pool.filter(p => !recent.has(p.id))
  if (available.length) return available[Math.abs(seed) % available.length]
  // A finite bank can be exhausted. Use the least recently seen prompt.
  return [...pool].sort((a, b) =>
    Math.max(0, ...used.filter(u => u.id === a.id).map(u => u.at)) -
    Math.max(0, ...used.filter(u => u.id === b.id).map(u => u.at)))[0]
}
export function nextPrompt(answer: string, history: Turn[], used: UsedPrompt[], now: number, recentPillars: Pillar[] = []) {
  const a = analyzeResponse(answer, history)
  const current = a.pillar ?? history.at(-1)?.pillar
  const recent = [...history.map(t => t.pillar), current]
  const same = !!current && recent.length >= 2 && recent.at(-2) === current
  if (a.length === 'long' || same) {
    const touched = new Set(recent.filter(Boolean))
    const next = pillars.find(p => !touched.has(p) && !recentPillars.includes(p)) ??
      pillars.find(p => !touched.has(p)) ?? pillars.find(p => p !== current) ?? pillars[0]
    return { ...pickPrompt(next, used, now, history.length), mode: 'horizontal' as const }
  }
  const kind = a.length === 'short' ? 'short' : a.absolute ? 'absolute' : a.hedge ? 'hedge' : a.emotion ? 'emotion' : a.slot ? 'slot' : ''
  const x = kind === 'absolute' ? a.absolute : kind === 'hedge' ? a.hedge : kind === 'emotion' ? a.emotion : a.slot?.phrase
  const group = kind === 'absolute' ? 'counter' : kind === 'emotion' ? (a.emotion === 'afraid' ? 'fear' : 'root') : kind === 'slot' ? 'root' : 'clarity'
  const prompt = kind && history.length % 2 === 0
    ? dynamicPrompt(kind, x ?? '', used, now) : pickPrompt(group, used, now, history.length)
  return { ...prompt, mode: 'vertical' as const }
}
export function synthesize(turns: Turn[]) {
  const answers = turns.map(t => t.answer.trim()).filter(Boolean)
  const sentences = answers.flatMap(a => a.match(/[^.!?]+[.!?]?/g)?.map(s => s.trim()).filter(Boolean) ?? [])
  const core = [...sentences].sort((a, b) => {
    const score = (s: string) => Math.min(s.split(/\s+/).length, 35) + (analyzeResponse(s).emotion ? 5 : 0)
    return score(b) - score(a)
  })[0] ?? ''
  const detected = [...new Set(answers.map(a => analyzeResponse(a).pillar).filter((p): p is Pillar => !!p))]
  const mood = [...new Set(emotions.filter(e => answers.some(a => contains(a, e))))]
  return { core, pillars: detected, mood }
}
