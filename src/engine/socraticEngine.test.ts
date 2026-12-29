import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeResponse, nextPrompt, pickPrompt, synthesize, type Turn } from './socraticEngine'
import { promptBank } from './promptBank'

test('bank and analysis cover deterministic boundaries and slots', () => {
  assert.ok(promptBank.length >= 120)
  assert.equal(new Set(promptBank.map(p => p.id)).size, promptBank.length)
  assert.equal(analyzeResponse('word '.repeat(11)).length, 'short')
  assert.equal(analyzeResponse('word '.repeat(12)).length, 'medium')
  assert.equal(analyzeResponse('word '.repeat(45)).length, 'medium')
  assert.equal(analyzeResponse('word '.repeat(46)).length, 'long')
  const a = analyzeResponse("I’m worried about my project deadline. I always feel anxious.")
  assert.equal(a.pillar, 'Work & Craft')
  assert.equal(a.absolute, 'always')
  assert.equal(a.emotion, 'anxious')
  assert.equal(a.slot?.phrase, 'my project deadline')
})
test('routing digs, pivots and avoids recently used bank IDs', () => {
  const now = 100000000
  const first = pickPrompt('quick', [], now)
  assert.notEqual(pickPrompt('quick', [{ id: first.id, at: now }], now).id, first.id)
  assert.equal(nextPrompt('It was fine', [], [], now).mode, 'vertical')
  assert.equal(nextPrompt('word '.repeat(46), [], [], now).mode, 'horizontal')
  const turn: Turn = { prompt: 'Q', promptId: 'q', answer: 'I slept', pillar: 'Energy & Body', mode: 'opening' }
  assert.equal(nextPrompt('I need rest after sleep', [turn], [], now).mode, 'horizontal')
  assert.equal(synthesize([turn]).core, 'I slept')
})
