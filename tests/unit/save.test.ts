import { describe, expect, it, vi } from 'vitest'
import { CHECKPOINT_KEY, SAVE_KEY, SAVE_VERSION, loadGame, saveGame, clearGame } from '@/services/save'
import { createInitialState } from '@/game/engine/initialState'
import { Player } from './helpers'

describe('save and load', () => {
  it('round-trips a finished investigation exactly', () => {
    const { d } = new Player().toDecision()
    saveGame(d)
    const r = loadGame()
    expect(r.status).toBe('ok')
    if (r.status === 'ok') expect(r.data).toEqual(d)
  })
  it('reports an empty slot', () => { clearGame(); expect(loadGame().status).toBe('empty') })
  it.each(['not json', '{"version":2}', '{"version":2,"data":{"player":{"room":"attic"}}}', '[]', 'null'])('sets aside a corrupt save: %s', (text) => {
    clearGame()
    localStorage.setItem(SAVE_KEY, text)
    expect(loadGame().status).toBe('corrupt')
    expect(loadGame().status).toBe('empty')
    expect(localStorage.getItem('the-last-signal.corrupt')).toBe(text)
  })
  it('migrates a version 1 save', () => {
    const d = createInitialState() as unknown as Record<string, Record<string, unknown>>
    delete d.evidence.layout; delete d.evidence.misses; delete (d as Record<string, unknown>).ending; delete (d as Record<string, unknown>).training
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, savedAt: '', data: d }))
    const r = loadGame()
    expect(r.status).toBe('ok')
    if (r.status === 'ok') expect(r.data.ending.seen).toEqual([])
  })
  it('rejects saves from the future', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION + 1, data: createInitialState() }))
    expect(loadGame().status).toBe('corrupt')
  })
  it('clamps hand-edited numbers', () => {
    const d = createInitialState(); d.ship.power = 9999; (d.ship as unknown as Record<string, unknown>).oxygen = 'lots'
    saveGame(d)
    const r = loadGame()
    if (r.status !== 'ok') throw new Error('expected ok')
    expect(r.data.ship.power).toBe(100)
    expect(r.data.ship.oxygen).toBe(60)
  })
  it('keeps working in memory when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(saveGame(createInitialState(), CHECKPOINT_KEY)).toBe(false)
    expect(loadGame(CHECKPOINT_KEY).status).toBe('ok')
  })
})
