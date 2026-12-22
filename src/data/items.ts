import type { ItemId } from '@/types/game'
export interface ItemDef { id: ItemId; name: string; description: string; use: string; usable?: boolean }
export const ITEMS: Record<ItemId, ItemDef> = {
  badge: { id: 'badge', name: "Dahl's security badge", description: 'Laminated, chewed at one corner. The photo has faded to a pale oval.', use: 'If something on this ship asks who you are, this is one answer.' },
  'swab-kit': { id: 'swab-kit', name: 'Swab kit', description: 'Sterile, in date sixty-one years ago.', use: 'Take a sample from the open cradle on the Bridge.' },
  residue: { id: 'residue', name: 'Cradle residue', description: 'A dark smear in a sealed tube.', use: 'Run it through the analyser in the Research Laboratory.' },
  sealant: { id: 'sealant', name: 'Hull sealant', description: 'One can. Expands forty times on contact with vacuum.', use: 'Use it to restore 20% hull integrity.', usable: true },
  regulator: { id: 'regulator', name: 'Reactor regulator', description: 'The part Okoro pulled out and hid. It hums faintly toward the reactor.', use: 'Seat it in the core cradle in the Reactor Chamber.' },
  canister: { id: 'canister', name: 'Oxygen canister', description: 'Emergency air, about ten minutes.', use: 'Use it to restore 30% oxygen.', usable: true },
  shard: { id: 'shard', name: 'Resonant shard', description: 'Weightless and warm. It keeps time with your pulse.', use: 'The spectrograph can read it. The lattice is missing it.' },
}
