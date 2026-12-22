import type { SoundId } from '@/types/game'
export const INTRO: { text: string; ms: number; sound?: SoundId }[] = [
  { text: 'There is a ship out here that nobody built.', ms: 5200, sound: 'pulse' },
  { text: 'Six people went aboard to find out what it was.\nThey called it the Eridu.', ms: 6200 },
  { text: 'Their last report ended in the middle of a word.', ms: 5200, sound: 'static' },
  { text: 'Something aboard has been transmitting ever since.', ms: 5200 },
  { text: 'This morning, for the first time in a long time, it stopped to listen.', ms: 5800, sound: 'pulse' },
  { text: 'And you opened your eyes.', ms: 4200, sound: 'glitch' },
]
