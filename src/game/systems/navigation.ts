import type { GameData, RoomId } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { reactOnEntry } from '@/game/narrative/memory'
import { ROOMS } from '@/data/rooms'

export const connected = (from: RoomId, to: RoomId) => ROOMS[from].exits.some((e) => e.to === to)

export function lockReason(d: GameData, room: RoomId): string | null {
  if (d.player.unlocked.includes(room)) return null
  switch (room) {
    case 'lab': return d.ship.power < 30 ? 'Locked. The door needs 30% power and a code.' : 'Locked. Security code required: ACCESS LAB <code> in the terminal.'
    case 'comms': return d.ship.power < 60 ? 'Sealed by Okoro. The lock needs 60% power and an override word.' : 'Sealed by Okoro. Override word required: ACCESS COMMS <word> in the terminal.'
    case 'containment': return 'Sealed. The door is asking for a name. It is not asking for a code.'
    default: return 'Locked.'
  }
}
/** Shortest path through unlocked rooms, so the deck plan can travel further than one door. */
export function route(d: GameData, to: RoomId): RoomId[] | null {
  const seen: Partial<Record<RoomId, RoomId | null>> = { [d.player.room]: null }
  const queue: RoomId[] = [d.player.room]
  while (queue.length) {
    const at = queue.shift()!
    if (at === to) {
      const path: RoomId[] = []
      for (let r: RoomId | null | undefined = to; r && r !== d.player.room; r = seen[r]) path.unshift(r)
      return path
    }
    for (const { to: n } of ROOMS[at].exits) if (!(n in seen) && d.player.unlocked.includes(n)) { seen[n] = at; queue.push(n) }
  }
  return null
}
export function enterRoom(c: Ctx, room: RoomId): boolean {
  if (room === c.d.player.room || !route(c.d, room)) return false
  c.d.player.room = room
  if (!c.d.player.visited.includes(room)) {
    c.d.player.visited.push(room)
    c.log(`Location discovered: ${ROOMS[room].name}`, 'info')
  }
  reactOnEntry(c)
  return true
}
