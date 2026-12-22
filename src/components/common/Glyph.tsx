/** A signal glyph from a 3x3 bitmap. */
export function Glyph({ bits, size = 56, color = '#20DCCB' }: { bits: string | null; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" role="img" aria-label={bits ? [0, 3, 6].map((r) => [...bits.slice(r, r + 3)].map((b) => (b === '1' ? 'lit' : 'dark')).join(' ')).join(', ') : 'missing glyph'}>
      <rect x=".5" y=".5" width="29" height="29" fill="#02080b" stroke={bits ? '#2b4a57' : '#8058D8'} strokeDasharray={bits ? undefined : '3 2'} />
      {bits ? [...bits].map((b, i) => <rect key={i} x={3 + (i % 3) * 8.4} y={3 + Math.floor(i / 3) * 8.4} width="7" height="7" fill={b === '1' ? color : '#10212B'} />) : <text x="15" y="20" textAnchor="middle" fontSize="14" fill="#b39af0">?</text>}
    </svg>
  )
}
