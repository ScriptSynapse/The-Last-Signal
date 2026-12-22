import { expect, test, type Page } from '@playwright/test'
import { ECHOES } from '@/data/echoes'
import { FIREWALL_ANSWER, ACCESS_GOAL, ACCESS_START, AUDIT, AUDIT_STEPS, CIPHER_KEY, RIGHTS, ROLES } from '@/game/puzzles/cyber'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { ROOMS } from '@/data/rooms'
import { CONDUIT_SOLUTION, CONDUIT_START, rotate } from '@/game/puzzles/conduits'
import { SIGNAL } from '@/game/puzzles/signal'
import { ENDINGS } from '@/game/endings/endings'
import { WORKSHOP_ENABLED } from '@/config'
import { CASES } from '@/data/cases'
import { MAILS, STEPS, STEP_START } from '@/game/puzzles/cyber'
import { Player } from '../unit/helpers'
import { FRAGMENT_IDS, type CaseId, type EndingId, type RoomId } from '@/types/game'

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
    await this.page.getByRole('button', { name: /^(Play the story|New story|New game)$/ }).click()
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
  async talk(name: string) {
    const e = ECHOES.find((x) => x.name === name)!
    await this.open(`Echo of ${name}`)
    await this.page.getByRole('button', { name: e.replies[0].text }).click()
    await this.page.getByRole('button', { name: `Leave ${name} be` }).click()
    await this.settle()
  }
  /** Takes the open case from puzzle to quick check, then leaves it. */
  private async debrief(id: CaseId) {
    const c = CASES.find((x) => x.id === id)!
    await expect(this.page.getByText(c.finding).first()).toBeVisible()
    await this.page.getByRole('button', { name: c.check.options[c.check.answer] }).click()
    await expect(this.page.getByText('Right.', { exact: true })).toBeVisible()
    await this.page.getByRole('button', { name: /Return to the ship|Back to the cases/ }).click()
    await expect(this.page.getByRole('dialog')).toHaveCount(0)
  }
  /** Solves whichever case is on screen, through its controls. */
  async work(id: CaseId) {
    const pg = this.page
    await pg.getByRole('button', { name: 'Start the case' }).click()
    if (id === 'phish') {
      for (const m of MAILS) {
        await pg.getByRole('radiogroup', { name: `Verdict on ${m.subject}` }).getByRole('radio', { name: m.fake ? 'Fake' : 'Genuine' }).click()
        if (m.fake) await pg.getByRole('radio', { name: m.reasons![m.reason!] }).click()
      }
      await pg.getByRole('button', { name: 'Check my answers' }).click()
    }
    if (id === 'firewall') {
      await pg.getByRole('button', { name: 'Test the rules' }).click()
      await expect(pg.getByText('✗ Allowed by rule 1').first()).toBeVisible()
      await pg.getByRole('switch', { name: 'Use rule: allow anything to anywhere' }).click()
      const order = ['r1', 'r2', 'r3', 'r4', 'r5'], name: Record<string, string> = { r5: 'deny the lattice to anywhere', r3: 'allow engineer console to reactor control', r2: 'deny anything to reactor control' }
      for (const [to, want] of FIREWALL_ANSWER.slice(0, 3).entries()) for (let at = order.indexOf(want.id); at > to; at--) { await pg.getByRole('button', { name: `Move rule ${name[want.id]} up` }).click(); [order[at - 1], order[at]] = [order[at], order[at - 1]] }
      await pg.getByRole('button', { name: 'Test the rules' }).click()
    }
    if (id === 'audit') {
      await pg.getByRole('dialog').getByRole('listitem').first().getByRole('button').click()
      await expect(pg.getByText(/Look for several in a row/)).toBeVisible()
      for (const s of AUDIT_STEPS) { const r = AUDIT.find((x) => x.id === s.answer)!; await pg.getByRole('button', { name: `${r.time} ${r.account} ${r.place} ${r.action} ${r.result}` }).click() }
    }
    if (id === 'cipher') {
      await pg.getByLabel('Key word').fill('dahl'); await pg.getByRole('button', { name: 'Try this key' }).click()
      await expect(pg.getByText('Still nonsense')).toBeVisible()
      await pg.getByLabel('Key word').fill(CIPHER_KEY); await pg.getByRole('button', { name: 'Try this key' }).click()
    }
    if (id === 'access') {
      for (const [r, row] of ACCESS_GOAL.entries()) for (const [c, v] of row.entries()) if (v !== ACCESS_START[r][c]) await pg.getByRole('checkbox', { name: `${ROLES[r]}: ${RIGHTS[c]}` }).click()
      await pg.getByRole('button', { name: 'Apply' }).click()
    }
    if (id === 'response') {
      const order = [...STEP_START]
      for (const [to, s] of STEPS.entries()) for (let at = order.indexOf(s.id); at > to; at--) { await pg.getByRole('button', { name: `Move ${s.text} up` }).click(); [order[at - 1], order[at]] = [order[at], order[at - 1]] }
      await pg.getByRole('button', { name: 'Run this plan' }).click()
    }
    await this.debrief(id)
  }
  async solve(id: CaseId, label: string) { await this.open(label); await this.work(id); await this.settle() }
  async connectAll() {
    await this.page.keyboard.press('b')
    for (const d of DEDUCTIONS) { for (const id of d.pair) await this.page.getByRole('dialog').locator('button[aria-pressed]', { hasText: EVIDENCE[id].name }).click(); await expect(this.page.getByRole('dialog').getByRole('status')).toContainText(d.title) }
    await this.page.keyboard.press('Escape')
    await this.settle()
  }
  async toDecision() {
    await this.use('Open cradle', "Commander's recorder", 'Forward viewport'); await this.type('STATUS')
    await this.go('reactor'); await this.use("Engineer's slate", 'Emergency locker'); await this.conduits(); await this.solve('firewall', 'Control network')
    await this.go('quarters'); await this.use('Six berths', "Medic's journal", "Dahl's locker", 'Tape player'); await this.solve('phish', 'Shared inbox'); await this.talk('Nair'); await this.type('REACTOR REBALANCE', 'ACCESS LAB 096')
    await this.go('lab'); await this.use('Sealed file', 'Suspended artefact', 'Workbench', 'Hidden case', 'Spectrograph'); await this.solve('cipher', 'Locked notebook'); await this.talk('Varga')
    await this.go('bridge'); await this.use('Open cradle', 'Registry console'); await this.solve('audit', 'Audit console'); await this.talk('Okoro'); await this.type('SCAN', 'LOGS 000')
    await this.go('lab'); await this.use('Sample analyser')
    await this.go('reactor'); await this.use('Core cradle', 'Resonance tap'); await this.talk('Reyes'); await this.type('REACTOR REBALANCE', 'ACCESS COMMS ANTIPHON')
    await this.go('comms'); await this.use("Yun's headset", 'Array buffer', 'Long-range antenna'); await this.solve('access', 'Permission table'); await this.talk('Yun'); await this.decode(); await this.type('ACCESS CONTAINMENT SEVENTH')
    await this.go('containment'); await this.use('Pressure suit', 'Six lights', 'Second cradle'); await this.solve('response', 'Breach console'); await this.talk('Dahl'); await this.connectAll(); await this.type('REACTOR REBALANCE')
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
  await page.getByRole('button', { name: /^(Play the story|New story|New game)$/ }).click()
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
  await expect(page.getByRole('button', { name: /^(Play the story|New story|New game)$/ })).toBeVisible()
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

test('workshop: learn, solve and finish all six cases', async ({ page }) => {
  test.skip(!WORKSHOP_ENABLED, 'Workshop mode is switched off in src/config.ts')
  const p = new Pilot(page)
  await p.start()
  await p.use("Commander's recorder")
  await page.waitForTimeout(1800)
  await page.reload()
  await page.getByRole('button', { name: /^Workshop/ }).click()
  await page.getByLabel('Team name').fill('Zero Day ⚡')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (const c of CASES) {
    await page.getByRole('button', { name: c.title }).click()
    await p.work(c.id)
  }
  // 720 at most, less one wrong try each on the firewall, audit and cipher
  await expect(page.getByText(/690 of 720/)).toBeVisible()
  await page.getByRole('button', { name: 'Field notes' }).click()
  await page.getByRole('radio', { name: 'Hinglish' }).click()
  await expect(page.getByText(/turant 1930 par call/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1800)
  await page.reload()
  await page.getByRole('button', { name: /^Continue Ch/ }).waitFor() // the story save is untouched
  await page.getByRole('button', { name: /^Workshop/ }).click()
  await expect(page.getByRole('button', { name: 'Continue as Zero Day ⚡' })).toBeVisible()
  await expect(page.getByText(/hosting/)).toHaveCount(0)
  expect(p.errors).toEqual([])
})

test('a beginner who only ever presses the guide button reaches the end', async ({ page }) => {
  const p = new Pilot(page)
  await p.start()
  const guide = page.getByRole('region', { name: 'Guide' }), dialog = page.getByRole('dialog')
  const solving: Record<string, CaseId> = Object.fromEntries(CASES.map((c) => [c.title, c.id]))
  for (let i = 0; i < 120; i++) {
    await p.settle()
    await guide.getByRole('button').first().click()
    await page.waitForTimeout(260)
    if (!(await dialog.count())) continue
    const title = (await dialog.getAttribute('aria-label')) ?? ''
    if (title.startsWith('It is waiting')) break
    if (title === 'System terminal') { await dialog.locator('.btn-main').click(); await page.keyboard.press('Escape') }
    else if (title === 'Investigation board') { await dialog.locator('.ring-amber').first().click(); await dialog.locator('.ring-amber').first().click(); await page.keyboard.press('Escape') }
    else if (title === 'Conduit lattice') { while (await dialog.getByRole('button', { name: 'Fix one tile for me' }).isVisible()) await dialog.getByRole('button', { name: 'Fix one tile for me' }).click(); await page.keyboard.press('Escape') }
    else if (title === 'Signal decoder') { await page.keyboard.press('Escape'); await p.settle(); await p.decode() }
    else if (solving[title]) await p.work(solving[title])
  }
  await expect(page.getByRole('dialog', { name: /It is waiting/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose this' }).first()).toBeEnabled()
  expect(p.errors).toEqual([])
})
