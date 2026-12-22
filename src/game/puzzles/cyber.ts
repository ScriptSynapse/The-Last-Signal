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
export function checkAccess(m: Matrix) {
  let extra = 0, missing = 0
  ACCESS_GOAL.forEach((row, r) => row.forEach((want, c) => { const has = !!m[r]?.[c]; if (has && !want) extra++; if (!has && want) missing++ }))
  return { extra, missing, ok: !extra && !missing }
}
