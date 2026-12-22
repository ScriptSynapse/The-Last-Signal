import { expect, test, type Page } from '@playwright/test'
import { ECHOES } from '@/data/echoes'
import { ACCESS_GOAL, ACCESS_START, AUDIT, AUDIT_STEPS, CIPHER_KEY, RIGHTS, ROLES } from '@/game/puzzles/cyber'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { ROOMS } from '@/data/rooms'
import { CONDUIT_SOLUTION, CONDUIT_START, rotate } from '@/game/puzzles/conduits'
import { SIGNAL } from '@/game/puzzles/signal'
import { ENDINGS } from '@/game/endings/endings'
import { Player } from '../unit/helpers'
import { FRAGMENT_IDS, type EndingId, type RoomId } from '@/types/game'

/** Plays through the visible interface only: clicks, typing and sliders, never the store. 3D is off here for speed. */
class Pilot {
  errors: string[] = []
  constructor(public page: Page) {
    page.on('pageerror', (e) => this.errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error') this.errors.push(m.text()) })
  }
  async start(settings: object = { graphics: 'off', motion: false }) {
    await this.page.addInitScript((s) => { if (!localStorage.getItem('the-last-signal.settings')) localStorage.setItem('the-last-signal.settings', s) }, JSON.stringify(settings))
    await this.page.goto('/')
    await this.page.getByRole('button', { name: 'New game' }).click()
    await this.page.getByRole('button', { name: 'Skip intro' }).click()
    await this.settle()
  }
  /** Reads any open card and answers any emergency until the room is quiet. */
  async settle() {
    const card = this.page.getByRole('button', { name: 'Continue', exact: true }), alarm = this.page.getByRole('alertdialog')
    for (let i = 0; i < 12; i++) {
      await this.page.waitForTimeout(60)
      if (await card.isVisible()) await card.click()
      else if (await alarm.isVisible()) await alarm.locator('button:enabled').first().click()
      else return
    }
  }
  async use(...labels: string[]) { for (const l of labels) { await this.page.getByLabel('Ship', { exact: true }).getByRole('button', { name: l }).click(); await this.settle() } }
  async go(room: RoomId) {
    await this.page.getByLabel('Missions', { exact: true }).getByRole('button', { name: ROOMS[room].name }).click()
    await expect(this.page.locator('footer')).toContainText(ROOMS[room].name)
    await this.page.waitForTimeout(250)
    await this.settle()
  }
  async type(...cmds: string[]) {
    await this.page.keyboard.press('t')
    const input = this.page.getByLabel('Command')
    for (const c of cmds) { await input.fill(c); await input.press('Enter') }
    await this.page.keyboard.press('Escape')
    await expect(this.page.getByRole('dialog')).toHaveCount(0)
    await this.settle()
  }
  async conduits() {
    await this.page.getByLabel('Ship', { exact: true }).getByRole('button', { name: 'Conduit lattice' }).click()
    for (let i = 0; i < CONDUIT_START.length; i++) for (let m = CONDUIT_START[i]; m !== CONDUIT_SOLUTION[i]; m = rotate(m)) {
      const b = this.page.getByRole('button', { name: `Row ${Math.floor(i / 5) + 1}, column ${(i % 5) + 1}:` })
      if (await b.isDisabled()) break
      await b.click()
    }
    await expect(this.page.getByText('2 of 2 outlets powered')).toBeVisible()
    await this.page.keyboard.press('Escape')
    await this.settle()
  }
  async decode() {
    await this.use('Signal decoder')
    for (const [i, id] of FRAGMENT_IDS.entries()) {
      await this.page.getByRole('tab', { name: `Fragment ${i + 1}` }).click()
      const t = SIGNAL[id].target
      await this.page.getByLabel('Frequency').fill(String(t.freq)); await this.page.getByLabel('Phase').fill(String(t.phase)); await this.page.getByLabel('Gain').fill(String(t.gain))
      await this.page.getByRole('button', { name: 'Lock carrier' }).click()
      await this.page.getByRole('button', { name: `Option ${SIGNAL[id].answer + 1}` }).click()
    }
    await expect(this.page.getByRole('dialog', { name: 'Transmission decoded' })).toBeVisible()
    await this.page.keyboard.press('Escape')
    await this.settle()
  }
  private open(label: string) { return this.page.getByLabel('Ship', { exact: true }).getByRole('button', { name: label }).click() }
  private async shut() { await this.page.keyboard.press('Escape'); await expect(this.page.getByRole('dialog')).toHaveCount(0); await this.settle() }
  async talk(name: string) {
    const e = ECHOES.find((x) => x.name === name)!
    await this.open(`Echo of ${name}`)
    await this.page.getByRole('button', { name: e.replies[0].text }).click()
    await this.page.getByRole('button', { name: `Leave ${name} be` }).click()
    await this.settle()
  }
  async auditLog() {
    await this.open('Audit console')
    await this.page.getByRole('dialog').getByRole('listitem').first().getByRole('button').click()
    await expect(this.page.getByRole('dialog').getByRole('status')).toContainText('Look for several in a row')
    for (const s of AUDIT_STEPS) { const r = AUDIT.find((x) => x.id === s.answer)!; await this.page.getByRole('button', { name: `${r.time} ${r.account} ${r.place} ${r.action} ${r.result}` }).click(); await expect(this.page.getByRole('dialog').getByRole('status')).toContainText(s.right.slice(0, 20)) }
    await expect(this.page.getByText('impossible travel')).toBeVisible()
    await this.shut()
  }
  async cipher() {
    await this.open('Locked notebook')
    await this.page.getByLabel('Key word').fill('dahl'); await this.page.getByRole('button', { name: 'Try this key' }).click()
    await expect(this.page.getByText('Still nonsense')).toBeVisible()
    await this.page.getByLabel('Key word').fill(CIPHER_KEY); await this.page.getByRole('button', { name: 'Try this key' }).click()
    await expect(this.page.getByText('Vigenère')).toBeVisible()
    await this.shut()
  }
  async access() {
    await this.open('Permission table')
    await this.page.getByRole('button', { name: 'Apply' }).click()
    await expect(this.page.getByText(/further than the policy/)).toBeVisible()
    for (const [r, row] of ACCESS_GOAL.entries()) for (const [c, v] of row.entries()) if (v !== ACCESS_START[r][c]) await this.page.getByRole('checkbox', { name: `${ROLES[r]}: ${RIGHTS[c]}` }).click()
    await this.page.getByRole('button', { name: 'Apply' }).click()
    await expect(this.page.getByText('least privilege')).toBeVisible()
    await this.shut()
  }
  async connectAll() {
    await this.page.keyboard.press('b')
    for (const d of DEDUCTIONS) { for (const id of d.pair) await this.page.getByRole('dialog').locator('button[aria-pressed]', { hasText: EVIDENCE[id].name }).click(); await expect(this.page.getByRole('dialog').getByRole('status')).toContainText(d.title) }
    await this.page.keyboard.press('Escape')
    await this.settle()
  }
  async toDecision() {
    await this.use('Open cradle', "Commander's recorder", 'Forward viewport'); await this.type('STATUS')
    await this.go('reactor'); await this.use("Engineer's slate", 'Emergency locker'); await this.conduits()
    await this.go('quarters'); await this.use('Six berths', "Medic's journal", "Dahl's locker", 'Tape player'); await this.talk('Nair'); await this.type('REACTOR REBALANCE', 'ACCESS LAB 096')
    await this.go('lab'); await this.use('Sealed file', 'Suspended artefact', 'Workbench', 'Hidden case', 'Spectrograph'); await this.cipher(); await this.talk('Varga')
    await this.go('bridge'); await this.use('Open cradle', 'Registry console'); await this.auditLog(); await this.talk('Okoro'); await this.type('SCAN', 'LOGS 000')
    await this.go('lab'); await this.use('Sample analyser')
    await this.go('reactor'); await this.use('Core cradle', 'Resonance tap'); await this.talk('Reyes'); await this.type('REACTOR REBALANCE', 'ACCESS COMMS ANTIPHON')
    await this.go('comms'); await this.use("Yun's headset", 'Array buffer', 'Long-range antenna'); await this.access(); await this.talk('Yun'); await this.decode(); await this.type('ACCESS CONTAINMENT SEVENTH')
    await this.go('containment'); await this.use('Pressure suit', 'Six lights', 'Second cradle'); await this.talk('Dahl'); await this.connectAll(); await this.type('REACTOR REBALANCE')
  }
  async finish(id: EndingId) {
    await this.page.getByLabel('Ship', { exact: true }).getByRole('button', { name: 'The empty place' }).click()
    await this.page.getByRole('dialog').locator('section', { hasText: ENDINGS[id].act }).getByRole('button', { name: 'Choose this' }).click()
    await this.page.getByRole('button', { name: 'Do it' }).click()
    await this.page.getByRole('button', { name: 'Skip' }).click()
    await expect(this.page.getByRole('heading', { name: ENDINGS[id].title })).toBeVisible()
    await expect(this.page.getByText('20 of 20')).toBeVisible()
    await expect(this.page.getByText('What the ship remembers of you')).toBeVisible()
  }
}

/** Software rendering is slow, so frames are thinned out; the scene and the input are the real ones. */
const thin = (page: Page) => page.addInitScript(() => { const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => setTimeout(() => raf(f), 160) as unknown as number })

test('the whole game, start to finish, through all three endings', async ({ page }) => {
  const p = new Pilot(page)
  await p.start()
  await p.toDecision()
  for (const id of ['transmission', 'termination', 'contact'] as EndingId[]) {
    await p.finish(id)
    await expect(page.getByText('6 of 6').first()).toBeVisible()
    if (id !== 'contact') { await page.getByRole('button', { name: 'Return to the decision' }).click(); await p.settle() }
  }
  await expect(page.getByText('Endings seen: 3 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Main menu' }).click()
  await expect(page.getByText('(3 of 3)')).toBeVisible()
  await page.getByRole('button', { name: 'New game' }).click()
  await page.getByRole('button', { name: 'Skip intro' }).click()
  await expect(page.getByRole('dialog', { name: 'You are awake' })).toBeVisible()
  expect(p.errors).toEqual([])
})

test('autosaves, continues after a reload, and resets only when confirmed', async ({ page }) => {
  const p = new Pilot(page)
  await p.start()
  await p.use("Commander's recorder")
  await p.go('reactor')
  await page.waitForTimeout(1900)
  await page.reload()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await expect(page.locator('footer')).toContainText('Reactor Chamber')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: "Commander's last entry" })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Reset progress' }).click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await page.getByRole('button', { name: 'Reset progress' }).click()
  await page.getByRole('button', { name: 'Reset and start over' }).click()
  await page.getByRole('button', { name: 'Skip intro' }).click()
  await p.settle()
  await expect(page.locator('footer')).toContainText('Bridge')
  expect(p.errors).toEqual([])
})

test('survives a corrupted save', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('the-last-signal.save', '{"version":2,"data":{"player":'))
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await expect(page.getByRole('button', { name: 'New game' })).toBeVisible()
})

test('locked doors explain themselves', async ({ page }) => {
  const p = new Pilot(page)
  await p.start()
  await page.getByLabel('Missions', { exact: true }).getByRole('button', { name: 'Research Laboratory' }).click()
  await expect(page.getByText(/The door needs 30% power/)).toBeVisible()
  await expect(page.locator('footer')).toContainText('Bridge')
})

test('fits a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const p = new Pilot(page)
  await p.start()
  await page.getByRole('button', { name: 'Mission', exact: true }).click()
  await page.getByLabel('Missions', { exact: true }).getByRole('button', { name: 'Crew Quarters' }).click()
  await expect(page.locator('footer')).toContainText('Crew Quarters')
  for (const k of ['e', 'b', 't', 'm', 'o', 'i']) {
    await page.keyboard.press(k)
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), k).toBeLessThanOrEqual(390)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

test('3D: markers and doors in the scene respond to the mouse', async ({ page }) => {
  await thin(page)
  const p = new Pilot(page)
  await p.start({ graphics: 'low', motion: true })
  await expect(page.locator('.world canvas')).toBeVisible()
  await page.locator('.marker', { hasText: "Commander's recorder" }).click({ timeout: 40_000 })
  await expect(page.getByRole('dialog', { name: "Commander's last entry" })).toBeVisible()
  await p.settle()
  await page.getByLabel('Missions', { exact: true }).getByRole('button', { name: 'Crew Quarters' }).click()
  await expect(page.locator('footer')).toContainText('Crew Quarters', { timeout: 20_000 })
  await expect(page.locator('.marker', { hasText: 'Tape player' })).toBeVisible({ timeout: 40_000 })
  expect(p.errors).toEqual([])
})

test('3D: every ending plays from the ship, and returns to it', async ({ page }) => {
  await thin(page)
  const { d } = new Player().toDecision()
  d.player.flags.briefed = true
  d.ship.power = 90
  await page.addInitScript((data) => { localStorage.setItem('the-last-signal.settings', '{"graphics":"low"}'); if (!localStorage.getItem('the-last-signal.save')) localStorage.setItem('the-last-signal.save', JSON.stringify({ version: 2, savedAt: '', data })) }, d)
  const p = new Pilot(page)
  await page.goto('/')
  await page.getByRole('button', { name: /^Continue/ }).click()
  for (const id of ['transmission', 'termination', 'contact'] as EndingId[]) {
    await expect(page.locator('.marker', { hasText: 'The empty place' })).toBeVisible({ timeout: 40_000 })
    await p.finish(id)
    await expect(page.locator('.world canvas')).toBeVisible()
    await page.getByRole('button', { name: 'Return to the decision' }).click()
  }
  expect(p.errors).toEqual([])
})
