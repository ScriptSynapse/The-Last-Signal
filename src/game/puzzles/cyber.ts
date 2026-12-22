/* Three optional puzzles built on real defensive-security ideas: reading logs, breaking a classical cipher, least privilege. */

export interface AuditRow { id: string; time: string; account: string; place: string; action: string; result: string }
export const AUDIT: AuditRow[] = [
  { id: 'a1', time: '07:58', account: 'nair', place: 'Quarters', action: 'Sign in', result: 'OK' },
  { id: 'a2', time: '09:02', account: 'reyes', place: 'Reactor', action: 'Sign in', result: 'OK' },
  { id: 'a3', time: '11:40', account: 'varga', place: 'Laboratory', action: 'Read sample list', result: 'OK' },
  { id: 'a4', time: '14:15', account: 'dahl', place: 'Bridge', action: 'Sign in', result: 'FAILED' },
  { id: 'a5', time: '14:16', account: 'dahl', place: 'Bridge', action: 'Sign in', result: 'OK' },
  { id: 'a6', time: '16:05', account: 'nair', place: 'Quarters', action: 'Sign out', result: 'OK' },
  { id: 'a7', time: '21:30', account: 'yun', place: 'Comms', action: 'Array check', result: 'OK' },
  { id: 'a8', time: '02:11', account: 'nair', place: 'Laboratory', action: 'Sign in', result: 'FAILED' },
  { id: 'a9', time: '02:11', account: 'nair', place: 'Laboratory', action: 'Sign in', result: 'FAILED' },
  { id: 'a10', time: '02:12', account: 'nair', place: 'Laboratory', action: 'Sign in', result: 'FAILED' },
  { id: 'a11', time: '02:13', account: 'nair', place: 'Laboratory', action: 'Sign in', result: 'OK' },
  { id: 'a12', time: '02:14', account: 'nair', place: 'Quarters', action: 'Sleep monitor', result: 'ASLEEP' },
  { id: 'a13', time: '02:20', account: 'nair', place: 'Laboratory', action: 'Copy 6 neural scans', result: 'OK' },
  { id: 'a14', time: '02:31', account: 'varga', place: 'Laboratory', action: 'Door, leaving', result: 'OK' },
]
export interface AuditStep { ask: string; answer: string; right: string; nudge: string }
export const AUDIT_STEPS: AuditStep[] = [
  { ask: 'Somebody guessed a password until it worked. Pick the entry where they got in.', answer: 'a11', right: 'Three failures in two minutes, then a success. That is a guessed password, not a tired doctor.', nudge: 'One failed try can be a typing mistake. Look for several in a row, then a success.' },
  { ask: 'Prove it was not Nair. Pick the entry that gives her an alibi.', answer: 'a12', right: 'One minute after "she" signed in to the Laboratory, her sleep monitor had her in bed. Nobody is in two places at once.', nudge: 'Look for the same account in a different place at almost the same time.' },
  { ask: 'So who was it? Pick the entry that gives them away.', answer: 'a14', right: 'Varga left the Laboratory at 02:31, and there is no record of her going in. She was already there, under somebody else’s name.', nudge: 'Someone left the Laboratory that night without ever arriving.' },
]
export const auditStep = (flags: Record<string, true>) => (flags['audit-solved'] ? 3 : flags['audit-2'] ? 2 : flags['audit-1'] ? 1 : 0)

const letter = (c: string) => c >= 'A' && c <= 'Z'
/** Vigenere: each letter is shifted by the matching letter of a repeating key. */
export function vigenere(text: string, key: string, dir: 1 | -1): string {
  const k = key.toUpperCase().replace(/[^A-Z]/g, '')
  if (!k) return text
  let i = 0
  return [...text].map((c) => (letter(c) ? String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + dir * (k.charCodeAt(i++ % k.length) - 65) + 26) % 26)) : c)).join('')
}
export const CIPHER_KEY = 'LUCIA'
export const CIPHER_PLAIN = 'IT ASKED WHOSE DREAMS THESE WERE. I SAID THEY WERE MINE. IT KNEW I WAS LYING, AND IT WAS KIND ABOUT IT.'
export const CIPHER_TEXT = vigenere(CIPHER_PLAIN, CIPHER_KEY, 1)

export const ROLES = ['Crew', 'Commander', 'Engineer', 'The lattice'] as const
export const RIGHTS = ['Read logs', 'Open doors', 'Send messages', 'Change reactor'] as const
export type Matrix = boolean[][]
export const ACCESS_START: Matrix = [[true, true, false, false], [true, false, false, true], [true, true, false, true], [true, true, true, true]]
export const ACCESS_GOAL: Matrix = [[true, false, false, false], [true, true, true, false], [true, false, false, true], [true, false, false, false]]
export const ACCESS_POLICY = [
  'Everyone may read the logs. Even the lattice: it has earned that much.',
  'Only the commander opens sealed doors.',
  'Only the commander sends messages off the ship.',
  'Only the engineer changes the reactor.',
  'Nobody keeps a right they do not need.',
]
/** `extra`: rights that should be taken away. `missing`: rights somebody needs and lacks. */
/** Wrong cells in each column, so the player knows where to look. */
export const accessColumns = (m: Matrix) => RIGHTS.map((_, c) => ACCESS_GOAL.filter((row, r) => row[c] !== !!m[r]?.[c]).length)
export function checkAccess(m: Matrix) {
  let extra = 0, missing = 0
  ACCESS_GOAL.forEach((row, r) => row.forEach((want, c) => { const has = !!m[r]?.[c]; if (has && !want) extra++; if (!has && want) missing++ }))
  return { extra, missing, ok: !extra && !missing }
}

/* Phishing: sort six messages, and say what gives the fakes away. Addresses use reserved .example names. */
export interface Mail { id: string; from: string; name: string; subject: string; body: string; link?: string; file?: string; fake: boolean; why: string; reasons?: [string, string, string]; reason?: number }
export const MAILS: Mail[] = [
  { id: 'm1', name: 'Priya Nair', from: 'nair@eridu.example', subject: 'Sleeping tablets', body: 'If you want them, come by the medbay before eight. No need to reply.', fake: false, why: 'Right address, no pressure, no link. It asks you to do nothing online.' },
  { id: 'm2', name: 'Cmdr. Okoro', from: '0koro@eridu.example', subject: 'URGENT: scan PIN needed', body: 'Reply with your neural scan PIN in the next 10 minutes or you will lose your berth. Do not discuss this with anyone.', fake: true, why: 'The address begins with a zero, not the letter O. It also adds pressure and asks for a secret.', reasons: ['It is written in capital letters', 'The sender is 0koro with a zero, and it demands a secret in a hurry', 'The commander never writes messages'], reason: 1 },
  { id: 'm3', name: 'Ship systems', from: 'systems@eridu.example', subject: 'Update tonight at 02:00', body: 'The consoles will restart. Nothing is needed from you.', fake: false, why: 'It tells you something and wants nothing back.' },
  { id: 'm4', name: 'IT Help', from: 'help@eridu.example', subject: 'Your mailbox is full', body: 'Sign in again to keep receiving messages.', link: 'https://eridu.example.login-check.example/mail', fake: true, why: 'Read the link from the right. It belongs to login-check.example. The word "eridu" at the front is decoration.', reasons: ['The link really leads to login-check.example', 'A mailbox can never be full', 'It uses https, which is unsafe'], reason: 0 },
  { id: 'm5', name: 'Marek Dahl', from: 'dahl@eridu.example', subject: 'Lab door code changed', body: 'I am not putting the new one in a message. Find me and I will tell you in person.', fake: false, why: 'This is good practice: he refuses to send a secret in writing.' },
  { id: 'm6', name: 'Ilse Varga', from: 'varga@eridu.example', subject: 'Your scan results', body: 'All healthy! Open the attached report for details.', file: 'results.pdf.exe', fake: true, why: 'The address is real, but the file is a program dressed up as a PDF. A trusted account can still send something dangerous.', reasons: ['Healthy results are never sent by message', 'Varga is not a doctor', 'The attachment ends in .exe, so it is a program and not a document'], reason: 2 },
]
export type Verdicts = Record<string, { fake?: boolean; reason?: number }>
export const checkMail = (m: Mail, v: Verdicts[string] | undefined) => v?.fake === m.fake && (!m.fake || v?.reason === m.reason)

/* Firewall: ordered rules, first match wins, default deny at the end. */
export interface Rule { id: string; act: 'ALLOW' | 'DENY'; from: string; to: string }
export const RULES: Rule[] = [
  { id: 'r1', act: 'ALLOW', from: 'anything', to: 'anywhere' },
  { id: 'r2', act: 'DENY', from: 'anything', to: 'reactor control' },
  { id: 'r3', act: 'ALLOW', from: 'engineer console', to: 'reactor control' },
  { id: 'r4', act: 'ALLOW', from: 'anything', to: 'alarm' },
  { id: 'r5', act: 'DENY', from: 'the lattice', to: 'anywhere' },
]
/** One order that works. */
export const FIREWALL_ANSWER: RuleSet = [{ id: 'r5', on: true }, { id: 'r3', on: true }, { id: 'r2', on: true }, { id: 'r4', on: true }, { id: 'r1', on: false }]
export interface Packet { from: string; to: string; want: 'ALLOW' | 'DENY'; why: string }
export const PACKETS: Packet[] = [
  { from: 'engineer console', to: 'reactor control', want: 'ALLOW', why: 'Reyes has to run the reactor' },
  { from: 'crew tablet', to: 'reactor control', want: 'DENY', why: 'Nobody runs a reactor from a tablet' },
  { from: 'the lattice', to: 'reactor control', want: 'DENY', why: 'This is how it got its power' },
  { from: 'smoke sensor', to: 'alarm', want: 'ALLOW', why: 'Alarms must always get through' },
  { from: 'the lattice', to: 'alarm', want: 'DENY', why: 'It learned to silence them' },
  { from: 'unknown device', to: 'crew records', want: 'DENY', why: 'Nobody knows what this is' },
]
export type RuleSet = { id: string; on: boolean }[]
export const RULE_START: RuleSet = RULES.map((r) => ({ id: r.id, on: true }))
export function judge(p: Packet, set: RuleSet): { act: 'ALLOW' | 'DENY'; by: string } {
  for (const s of set) {
    const r = RULES.find((x) => x.id === s.id)
    if (s.on && r && (r.from === 'anything' || r.from === p.from) && (r.to === 'anywhere' || r.to === p.to)) return { act: r.act, by: r.id }
  }
  return { act: 'DENY', by: 'default' }
}
/** Says what the first problem is, in words, without giving the fix away entirely. */
export function firewallCoach(set: RuleSet): string {
  const pos = (id: string) => set.findIndex((x) => x.id === id && x.on), before = (a: string, b: string) => pos(a) >= 0 && (pos(b) < 0 || pos(a) < pos(b))
  if (before('r1', 'r2') || before('r1', 'r5')) return 'Look at "Allow anything to anywhere". It matches everything, so the rules below it are never read. Do you need it at all?'
  if (pos('r3') < 0) return 'The engineer cannot reach the reactor. There is a rule for that, but it is switched off.'
  if (before('r2', 'r3')) return 'The engineer is locked out. The rule that blocks everyone from the reactor is read before the one that lets the engineer in. Swap them.'
  if (pos('r4') < 0) return 'The smoke sensor cannot raise the alarm. The rule that allows it is switched off.'
  if (pos('r5') < 0) return 'The lattice can still reach the alarm. The rule that blocks the lattice is switched off.'
  if (before('r4', 'r5')) return 'The lattice can still reach the alarm. "Allow anything to alarm" is read before the rule that blocks the lattice. Which one should come first?'
  if (pos('r1') >= 0) return 'One stranger still gets through. The unknown device matches "Allow anything to anywhere". Switch that rule off.'
  return 'Something still gets through. Check the rows marked with a cross.'
}
export const firewallOk = (set: RuleSet) => PACKETS.every((p) => judge(p, set).act === p.want)

/* Incident response: put the steps in order. */
export const STEPS = [
  { id: 's1', nudge: 'The first step is not right yet. Before you act, what do you need to find out?', text: 'Check the sensors and logs to confirm what is really happening', phase: 'Identify' },
  { id: 's2', nudge: 'You know what is happening. Now stop it from spreading.', text: 'Seal the chamber off from the rest of the ship', phase: 'Contain' },
  { id: 's3', nudge: 'It is contained. Before you clean anything, what would you need later to understand the attack?', text: 'Copy the logs before anything is changed', phase: 'Preserve evidence' },
  { id: 's4', nudge: 'You have the evidence. Now remove the cause.', text: 'Cancel the stolen account and close the way in', phase: 'Eradicate' },
  { id: 's5', nudge: 'The cause is gone. What do people on the ship need next?', text: 'Bring systems back one at a time, and watch them', phase: 'Recover' },
  { id: 's6', nudge: 'One step left.', text: 'Write down what failed, and fix it', phase: 'Learn' },
]
export const STEP_START = ['s4', 's6', 's2', 's5', 's1', 's3']
export const stepsRight = (order: string[]) => { let n = 0; while (n < STEPS.length && order[n] === STEPS[n].id) n++; return n }
