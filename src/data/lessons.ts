import type { CaseId } from '@/types/game'

/** Shown before each puzzle. Assumes nothing: one idea, one everyday comparison, and what to do with your hands. */
export interface Lesson { idea: string; like: string; steps: [string, string, string]; hi: { idea: string; like: string; steps: [string, string, string] } }
export const LESSONS: Record<CaseId, Lesson> = {
  phish: {
    idea: 'Phishing is a fake message that pretends to come from somebody you trust. It wants you to send a secret, click a link, or open a file.',
    like: 'Like a stranger at your door wearing a delivery uniform. The uniform looks right. The questions do not.',
    steps: ['Read each message. Check who sent it, where a link goes, and what a file is called.', 'Choose Genuine or Fake.', 'If it is fake, choose what gives it away.'],
    hi: { idea: 'Phishing ek nakli message hota hai jo kisi bharose wale insaan ka naam use karta hai. Woh chahta hai ki tum secret bhejo, link kholo ya file kholo.', like: 'Jaise koi ajnabi delivery ki uniform pehen kar darwaze par aaye. Uniform sahi lagti hai, par sawaal ajeeb hote hain.', steps: ['Har message padho. Kisne bheja, link kahan jaata hai aur file ka naam kya hai, yeh dekho.', 'Genuine (asli) ya Fake (nakli) choose karo.', 'Agar fake hai, toh batao kis cheez se pata chala.'] },
  },
  firewall: {
    idea: 'A firewall is a guard with a list of rules. It reads the list from the top, and the first rule that fits decides. It does not read any further.',
    like: 'Like a doorman with a guest list. If the first line says "let everyone in", the rest of the list does not matter.',
    steps: ['Press "Test the rules" once, to see what goes wrong.', 'Switch rules off, or move them up and down with the arrows.', 'Test again until every row has a tick.'],
    hi: { idea: 'Firewall ek guard hai jiske paas rules ki list hai. Woh upar se padhta hai, aur jo rule pehle match ho, wahi final. Uske neeche ka kuch nahi padhta.', like: 'Jaise party ke gate par guest list. Agar pehli line "sabko andar aane do" hai, toh baaki list ka koi matlab nahi.', steps: ['Pehle ek baar "Test the rules" dabao, aur dekho kya galat hai.', 'Rules ko Off karo, ya arrows se upar neeche karo.', 'Phir test karo, jab tak har row mein tick na aa jaye.'] },
  },
  audit: {
    idea: 'Computers keep a diary called a log. Every line says who did something, where, when, and whether it worked. By comparing lines, you can catch somebody lying.',
    like: 'Like checking a hostel register. If one person signed in at the gate and in the mess at the same minute, one of those entries is not really them.',
    steps: ['Read the question at the top.', 'Use the name buttons to see one person at a time.', 'Click the line in the log that answers the question. There are three questions.'],
    hi: { idea: 'Computer ek diary rakhta hai jise log kehte hain. Har line batati hai kisne, kahan, kab kya kiya, aur woh kaam hua ya fail. Lines compare karke jhooth pakda jaata hai.', like: 'Jaise hostel ka register. Agar ek hi insaan ki entry gate aur mess dono mein ek hi minute par hai, toh ek entry uski nahi hai.', steps: ['Upar wala question padho.', 'Name buttons se ek-ek insaan ki entries dekho.', 'Log ki us line par click karo jo question ka answer hai. Total teen questions hain.'] },
  },
  cipher: {
    idea: 'A cipher scrambles a message using a secret word, called the key. With the right key the message becomes readable. With a wrong key you see nonsense.',
    like: 'Like a lock on a diary. The lock can be strong, but if the key is under the pillow, anyone can read it.',
    steps: ['Read the clue about the key.', 'Type a word. The bottom row of letters changes as you type.', 'When the bottom row turns into real English, press "Try this key".'],
    hi: { idea: 'Cipher ek secret word (key) se message ko jumble kar deta hai. Sahi key daalo toh message padh sakte ho, galat key daalo toh bakwaas dikhta hai.', like: 'Jaise diary ka lock. Lock kitna bhi strong ho, agar chaabi takiye ke neeche hai toh koi bhi padh lega.', steps: ['Key ke baare mein clue padho.', 'Ek word type karo. Neeche wali letters ki row saath saath badlegi.', 'Jab neeche wali row sahi English ban jaye, "Try this key" dabao.'] },
  },
  access: {
    idea: 'Least privilege means that everybody gets only the access their job needs. If one account is stolen, the thief can do very little with it.',
    like: 'Like keys at home. The cook needs the kitchen key, not the key to the safe.',
    steps: ['Read the policy, one line at a time.', 'Each policy line is about one column. Click the cells to switch between Yes and No.', 'Press Apply. The game tells you which column still needs work.'],
    hi: { idea: 'Least privilege matlab har kisi ko sirf utna access do jitna uske kaam ke liye chahiye. Phir ek account chori bhi ho jaye toh nuksaan kam hota hai.', like: 'Jaise ghar ki chaabiyan. Cook ko kitchen ki chaabi chahiye, locker ki nahi.', steps: ['Policy ki ek-ek line padho.', 'Har line ek column ke baare mein hai. Cell par click karke Yes ya No karo.', 'Apply dabao. Game bata dega kis column mein abhi galti hai.'] },
  },
  response: {
    idea: 'When something goes wrong, the order matters. First find out what is happening, then stop it spreading, and only then clean up.',
    like: 'Like a kitchen fire. You do not start by repainting the wall. You check, put it out, and later find out why it began.',
    steps: ['Read the six steps.', 'Move them with the arrows, so that the first thing to do is at the top.', 'Press "Run this plan". Steps that are right turn green, from the top.'],
    hi: { idea: 'Jab kuch galat hota hai, toh order important hai. Pehle samjho kya ho raha hai, phir failne se roko, aur uske baad safai karo.', like: 'Jaise kitchen mein aag lagna. Pehla kaam deewar paint karna nahi hota. Pehle dekho, bujhao, aur baad mein pata karo kyun lagi.', steps: ['Chhe steps padho.', 'Arrows se unhe move karo, taaki sabse pehla kaam sabse upar ho.', '"Run this plan" dabao. Upar se jo steps sahi hain, woh green ho jayenge.'] },
  },
}
