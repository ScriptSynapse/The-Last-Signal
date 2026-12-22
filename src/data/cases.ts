import type { CaseId, GameData, RoomId } from '@/types/game'

export interface CaseNote { line: string; how: string; spot: string; protect: string; hinglish: string; terms: [string, string][] }
export interface CaseDef {
  id: CaseId
  n: number
  room: RoomId
  title: string
  topic: string
  /** Story set-up, shown at the top of the case. */
  brief: string
  /** Extra story evidence for workshop players, who have not explored the ship. */
  exhibit?: string
  hints: [string, string]
  /** What the solved case proves in the story. */
  finding: string
  /** The idea behind it, in the real world. */
  real: string
  check: { ask: string; options: [string, string, string, string]; answer: number; why: string }
  note: CaseNote
}
export const CASES: CaseDef[] = [
  {
    id: 'phish', n: 1, room: 'quarters', title: 'The message everyone answered', topic: 'Phishing',
    brief: 'Day 111. The night before the crew’s neural scans were stolen, six messages reached the shared inbox. Three are genuine. Three are traps, and somebody answered one of them.',
    hints: ['Read the sender’s address one character at a time. Then ask what the message wants you to do.', 'Look for a zero pretending to be a letter, a link that ends in the wrong name, and a file with two endings.'],
    finding: 'Somebody posing as the commander asked the crew for their scan PINs. Yun answered in under ten minutes, because it said "urgent".',
    real: 'Most attacks begin with a person, not a program. A fake message borrows a trusted name, adds pressure, and asks for something it should not need.',
    check: { ask: 'Your bank texts: "Account blocked. Verify in 15 minutes", with a link. What is the safest first move?', options: ['Open the link, but type nothing in', 'Reply and ask whether it is really them', 'Open the bank’s own app, or call the number on your card', 'Forward it to friends to see if they got it too'], answer: 2, why: 'Use a route you already trust. The link, and any reply, both lead back to whoever sent it.' },
    note: {
      line: 'A fake message that tricks you into giving away a secret or opening something harmful.',
      how: 'The attacker copies a name you trust, creates urgency or fear, and gives you one easy thing to click, open or send. It arrives by email, SMS (smishing), phone call (vishing) or a QR code.',
      spot: 'A sender address that is slightly wrong. Pressure to act now. A request for a password, PIN or OTP. A link whose real domain is not the one you expect. An attachment you did not ask for.',
      protect: 'Never share an OTP or PIN. Reach the company through its own app or website. Turn on multi-factor sign-in. Report the message, even if you already clicked.',
      hinglish: 'Phishing matlab koi apna banke tumse galti karwana. Message mein darr ya jaldi hoti hai: "account block ho jayega, abhi click karo". Rule simple hai: message ke link se mat jao, khud app ya website khol ke check karo. OTP kisi ko nahi, bank wale ko bhi nahi.',
      terms: [['Spoofing', 'Making a message look as if somebody else sent it'], ['Domain', 'The name a link really leads to: the last part before the first single slash'], ['Social engineering', 'Attacking people’s trust instead of their computers']],
    },
  },
  {
    id: 'firewall', n: 2, room: 'reactor', title: 'The open line to the reactor', topic: 'Firewall rules',
    brief: 'The reactor’s control network has a firewall, and still the lattice walked straight through it. The rules are read from top to bottom, and the first one that matches decides. Whoever wrote them was in a hurry.',
    hints: ['Look at the very first rule. While it is there, does any rule below it ever get used?', 'Switch off "allow anything to anywhere". Then put each exception above the wider rule it is an exception to.'],
    finding: 'A single careless rule at the top let everything through. The lattice never broke in. The way was open.',
    real: 'Firewalls usually check rules in order and stop at the first match. One rule that is too wide, placed too high, silently cancels all the careful ones below it.',
    check: { ask: 'What should a firewall do with traffic that no rule mentions?', options: ['Block it', 'Allow it, and write it in the log', 'Allow it once, then ask', 'Send it back to the first rule'], answer: 0, why: 'This is called default deny. Allow what you know you need, and let everything else fail safely.' },
    note: {
      line: 'A gatekeeper that decides which network traffic may pass, using a list of rules.',
      how: 'Each rule names a source, a destination and an action. Many firewalls read the list from the top and act on the first match, so the order is part of the meaning.',
      spot: 'Rules that say "any to any". Old temporary rules nobody removed. An exception placed below the rule it was meant to override, so it never runs.',
      protect: 'End with default deny. Put specific rules above general ones. Separate important systems into their own network. Review the list regularly.',
      hinglish: 'Firewall ek gate ka guard hai jiske paas list hai: kaun andar aa sakta hai, kaun nahi. Guard list upar se padhta hai aur pehla match milte hi ruk jaata hai. Agar pehli line hi "sabko aane do" hai, toh neeche ki poori list bekaar.',
      terms: [['Default deny', 'Block everything that is not explicitly allowed'], ['Segmentation', 'Splitting a network so that one break-in cannot reach everything'], ['Rule order', 'Which rule is checked first; often it decides the result']],
    },
  },
  {
    id: 'audit', n: 3, room: 'bridge', title: 'The night sign-in', topic: 'Log analysis',
    brief: 'Day 112. Six neural scans were copied at 02:20 under the medic’s name. Nair swore she was asleep. The log knows who is telling the truth.',
    hints: ['Filter by "nair" and read only what happens after midnight.', 'Compare the two Nair entries at 02:13 and 02:14. Then look for a door entry with no arrival to match it.'],
    finding: 'Varga guessed the medic’s password and copied the crew’s scans while everyone slept.',
    real: 'Several failed sign-ins followed by a success point to password guessing. The same account active in two places at once is called impossible travel. Analysts hunt for both.',
    check: { ask: 'Which of these looks most like an account that has been taken over?', options: ['One wrong password at 9 am, then a normal sign-in', 'A sign-in from the usual laptop on a Sunday', 'A password changed by its owner at the help desk', 'A sign-in from Pune at 10:00 and another from Berlin at 10:20'], answer: 3, why: 'Nobody travels from Pune to Berlin in twenty minutes. The other three all have ordinary explanations.' },
    note: {
      line: 'Reading the records that systems keep, to work out what really happened.',
      how: 'Computers write down sign-ins, file copies, errors and door entries. One line rarely proves anything. The story appears when you compare lines: who, where, when, and what is missing.',
      spot: 'Many failures and then a success. Activity at strange hours. One account in two places. Large copies of data. An exit with no entrance.',
      protect: 'Lock or slow down accounts after repeated failures. Use multi-factor sign-in, so a guessed password is not enough. Keep logs somewhere an intruder cannot edit them.',
      hinglish: 'Logs system ki diary hain. Ek line se kuch prove nahi hota, par lines ko compare karo toh sach dikhta hai. Teen baar password fail, phir success, matlab koi guess kar raha tha. Aur ek hi insaan do jagah ek saath nahi ho sakta.',
      terms: [['Brute force', 'Trying passwords until one works'], ['Impossible travel', 'Sign-ins too far apart to be the same person'], ['SIEM', 'Software that collects logs and raises alerts about patterns like these']],
    },
  },
  {
    id: 'cipher', n: 4, room: 'lab', title: 'The locked notebook', topic: 'Encryption and keys',
    brief: 'Varga wrote one page she did not want the commander to read. Every letter has been shifted by a repeating key word. She even left a clue to the key, which was her mistake.',
    exhibit: 'From a tape found beside engineer Tomas Reyes’s bunk, labelled "For Lucía":\n"Hola, mi vida. I know I promised you whales, but listen to this instead. Hear it? That’s the ship."',
    hints: ['Tomas Reyes left a tape in the Crew Quarters. The key is the name on its label.', 'Five letters, no accent: L _ C _ A.'],
    finding: 'Varga lied to the intelligence about whose minds it was reading. It knew, and it forgave her.',
    real: 'This is a Vigenère cipher. It looks random, but the key repeats, so patterns leak through and it can be broken without the key. Modern ciphers such as AES are designed so that this does not happen.',
    check: { ask: 'Your files are protected with strong modern encryption. What is an attacker most likely to go after?', options: ['The mathematics of the cipher', 'The key, or the person who has it', 'The size of the files', 'The colour of the padlock icon'], answer: 1, why: 'Good ciphers are very hard to break. Keys get written on notes, reused, guessed, or handed over. Varga’s was on the cover.' },
    note: {
      line: 'Scrambling information so that only somebody with the key can read it.',
      how: 'A cipher mixes the message with a key. With the right key it unscrambles; without it, you see noise. Today the same idea protects your chats, payments and any website address that starts with https.',
      spot: 'Weak encryption shows patterns: repeats, familiar letter counts, short keys. Weak habits are more common: the key kept next to the lock.',
      protect: 'Use well-known, modern encryption, and never invent your own. Keep keys away from the data they protect. Use long, unique passphrases and a password manager.',
      hinglish: 'Encryption matlab message ko taale mein band karna, aur key uski chaabi hai. Taala kitna bhi strong ho, chaabi doormat ke neeche rakhi toh kya fayda? Isliye attacker aksar taala nahi todta, chaabi dhoondhta hai.',
      terms: [['Plaintext and ciphertext', 'The message before and after scrambling'], ['Key', 'The secret that locks or unlocks the message'], ['AES', 'A modern cipher used almost everywhere today']],
    },
  },
  {
    id: 'access', n: 5, room: 'comms', title: 'Too many keys', topic: 'Least privilege',
    brief: 'On Day 113 the lattice could open doors, change the reactor and send messages to Earth. Nobody hacked those rights. Somebody had simply ticked every box. Commander Okoro wrote a policy, and never got to apply it.',
    hints: ['Read the policy one line at a time, and fix one column for each line.', 'Reading logs is a yes for everyone. Each of the other three columns has exactly one yes.'],
    finding: 'The lattice can still be heard, but it can no longer act on its own. If you send a message to Earth, this will matter.',
    real: 'This is the principle of least privilege: give each person or program only the rights it needs, so that one stolen account cannot take the whole system with it.',
    check: { ask: 'A torch app asks for your contacts, microphone and location. What does least privilege say?', options: ['Refuse, because a torch does not need them', 'Allow it if the app has good reviews', 'Allow it once, to see what it does', 'Allow only the microphone'], answer: 0, why: 'Ask what the job needs. A torch needs the light, and nothing else.' },
    note: {
      line: 'Everyone gets the access their job needs, and nothing more.',
      how: 'Instead of asking "who can we trust?", you ask "what does this task need?". If an account is stolen, the thief gets only that small set of rights.',
      spot: 'Shared admin accounts. Apps with permissions they never use. People who changed jobs and kept their old access.',
      protect: 'Start from zero and add rights when they are needed. Review permissions often. Check your own phone: camera, microphone, location, contacts.',
      hinglish: 'Jitna kaam, utni hi permission. Ghar ka cook ko kitchen ki chaabi chahiye, locker ki nahi. Agar uski chaabi chori bhi ho gayi, toh nuksaan sirf kitchen tak. Apne phone mein bhi dekho: torch app ko contacts kyun chahiye?',
      terms: [['Role-based access', 'Giving rights to a job, not to a person'], ['Privilege escalation', 'When an intruder gains more rights than they started with'], ['Zero trust', 'Checking every request, even from inside the network']],
    },
  },
  {
    id: 'response', n: 6, room: 'containment', title: 'The breach is still open', topic: 'Incident response',
    brief: 'Everything the crew did on Day 131 was brave, and most of it was in the wrong order. They pulled cables before they knew what was happening, and lost the evidence. You get to do it properly.',
    hints: ['Before you act, be sure of what you are dealing with. Before you clean, stop it spreading.', 'Confirm, contain, copy the evidence, remove, recover, learn.'],
    finding: 'With a plan, the breach closes in minutes. The crew had courage. What they lacked was a checklist.',
    real: 'Security teams rehearse this order: identify, contain, eradicate, recover, learn. The first instinct, to wipe everything at once, destroys the evidence and often leaves the way in open.',
    check: { ask: 'A laptop at college is showing a ransom note. What should happen first?', options: ['Pay quickly, before the price goes up', 'Format it, so the problem is gone', 'Keep using it carefully until the exam is over', 'Disconnect it from the network and tell the IT team'], answer: 3, why: 'Contain it first, so that it cannot spread, and bring in people who can help. Formatting destroys the evidence, and paying guarantees nothing.' },
    note: {
      line: 'A practised plan for the moment something goes wrong.',
      how: 'Confirm it is real. Contain it, so it stops spreading. Save the evidence. Remove the cause. Bring systems back while watching them. Then write down what you learned.',
      spot: 'Signs that you are in an incident: files that will not open, accounts you are locked out of, messages you did not send, machines that are suddenly slow or loud.',
      protect: 'Keep backups that are not connected to your computer, and test them. Know who to call before you need them. In India, report cybercrime at cybercrime.gov.in, and for money fraud call 1930 at once.',
      hinglish: 'Problem aaye toh panic mein sab delete mat karo. Order yaad rakho: pehle confirm karo, phir failne se roko, evidence bachao, cause hatao, dheere dheere wapas laao, aur end mein seekho. Paise ka fraud ho toh turant 1930 par call karo.',
      terms: [['Containment', 'Stopping a problem from spreading'], ['Eradication', 'Removing the cause and closing the way in'], ['Ransomware', 'Malware that locks files and demands payment']],
    },
  },
]
export const CASE_BY_ID = Object.fromEntries(CASES.map((c) => [c.id, c])) as Record<CaseId, CaseDef>
export const caseSolved = (d: GameData, id: CaseId) => !!d.player.flags[`${id}-solved`]
export const casesDone = (d: GameData) => CASES.filter((c) => caseSolved(d, c.id)).length
