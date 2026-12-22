/** Conduit lattice: rotate tiles until the inlet feeds both outlets. Bits: N=1 E=2 S=4 W=8. */
export const COLS = 5
export const ROWS = 4
const N = 1, E = 2, S = 4, W = 8

/** Solved orientation of every tile. The puzzle starts from a scrambled copy. */
export const CONDUIT_SOLUTION = [
  S | E, S | E, E | W, E | W, E | W,
  E | W, N | S | W, N | S, S | W, N | E | S,
  N | E, N | S, S | E, S | W, N | S,
  E | W, N | E, N | W, N | E, E | W,
]
const TURNS = [1, 1, 1, 0, 1, 1, 2, 1, 3, 1, 2, 1, 3, 1, 0, 0, 2, 1, 3, 1]
export const INLET = { row: 1, col: 0 }
export const OUTLETS = [{ row: 0, col: 4 }, { row: 3, col: 4 }]

export const rotate = (m: number) => ((m << 1) | (m >> 3)) & 15
export const CONDUIT_START = CONDUIT_SOLUTION.map((m, i) => { let r = m; for (let k = 0; k < TURNS[i]; k++) r = rotate(r); return r })

/** Flood-fills from the inlet and reports which tiles carry power. */
export function flow(tiles: number[]): { live: Set<number>; outlets: boolean[]; solved: boolean } {
  const live = new Set<number>()
  const start = INLET.row * COLS + INLET.col
  const queue = tiles[start] & W ? [start] : []
  queue.forEach((i) => live.add(i))
  while (queue.length) {
    const i = queue.pop()!
    const r = Math.floor(i / COLS), c = i % COLS
    for (const [bit, back, dr, dc] of [[N, S, -1, 0], [E, W, 0, 1], [S, N, 1, 0], [W, E, 0, -1]]) {
      if (!(tiles[i] & bit)) continue
      const nr = r + dr, nc = c + dc
      if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue
      const j = nr * COLS + nc
      if (tiles[j] & back && !live.has(j)) { live.add(j); queue.push(j) }
    }
  }
  const outlets = OUTLETS.map((o) => { const i = o.row * COLS + o.col; return live.has(i) && !!(tiles[i] & E) })
  return { live, outlets, solved: outlets.every(Boolean) }
}
