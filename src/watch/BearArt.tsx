/** Bo the Bear, drawn in SVG for the Body Parts episode. The named part moves and gets a glowing ring. */
export type BearPart = 'head' | 'ear' | 'eye' | 'nose' | 'mouth' | 'teeth' | 'tongue' | 'arm' | 'leg' | 'foot'

const RING: Record<BearPart, [number, number, number]> = {
  head: [100, 78, 66], ear: [148, 40, 26], eye: [120, 72, 15], nose: [100, 94, 15], mouth: [100, 113, 20],
  teeth: [100, 110, 18], tongue: [100, 118, 15], arm: [160, 128, 30], leg: [126, 212, 24], foot: [128, 238, 20],
}

export function BearArt({ part, t, size }: { part?: BearPart; t: number; size: string }) {
  const s = Math.sin(t * 5)
  const nod = part === 'head' ? s * 8 : 0
  const ear = part === 'ear' ? s * 14 : 0
  const wink = part === 'eye' && (t % 1.4) < 0.35
  const open = part === 'mouth' || part === 'teeth' || part === 'tongue'
  const armUp = part === 'arm' ? -125 + s * 10 : 0
  const legUp = part === 'leg' ? -14 - Math.abs(s) * 6 : 0
  const tap = part === 'foot' ? Math.max(0, Math.sin(t * 9)) * -14 : 0
  const ring = part ? RING[part] : null
  return (
    <svg viewBox="-10 -10 220 270" style={{ width: size, height: 'auto' }} className="overflow-visible drop-shadow-[0_8px_6px_rgba(60,30,90,0.2)]" aria-hidden>
      {/* body */}
      <ellipse cx="100" cy="172" rx="52" ry="58" fill="#A86B3C" />
      <ellipse cx="100" cy="182" rx="32" ry="38" fill="#E7C08F" />
      {/* arms */}
      <ellipse cx="48" cy="160" rx="16" ry="36" fill="#96592E" transform="rotate(20 48 132)" />
      <g transform={`rotate(${armUp} 150 132)`}><ellipse cx="152" cy="160" rx="16" ry="36" fill="#96592E" transform="rotate(-20 152 132)" /></g>
      {/* legs + feet */}
      <g><rect x="60" y="200" width="30" height="34" rx="14" fill="#96592E" /><ellipse cx="74" cy="238" rx="22" ry="12" fill="#96592E" /><ellipse cx="74" cy="240" rx="11" ry="6" fill="#E7C08F" /></g>
      <g transform={`translate(0 ${legUp})`}>
        <rect x="110" y="200" width="30" height="34" rx="14" fill="#96592E" />
        <g transform={`rotate(${tap} 112 238)`}><ellipse cx="126" cy="238" rx="22" ry="12" fill="#96592E" /><ellipse cx="126" cy="240" rx="11" ry="6" fill="#E7C08F" /></g>
      </g>
      {/* head */}
      <g transform={`rotate(${nod} 100 120)`}>
        <g transform={`rotate(${-ear * 0.4} 52 50)`}><circle cx="52" cy="40" r="22" fill="#A86B3C" /><circle cx="52" cy="40" r="11" fill="#E7C08F" /></g>
        <g transform={`rotate(${ear} 148 50)`}><circle cx="148" cy="40" r="22" fill="#A86B3C" /><circle cx="148" cy="40" r="11" fill="#E7C08F" /></g>
        <circle cx="100" cy="80" r="56" fill="#B5773F" />
        <ellipse cx="100" cy="104" rx="28" ry="22" fill="#E7C08F" />
        <ellipse cx="80" cy="72" rx="7" ry={7} fill="#2B1F4A" /><circle cx="82" cy="70" r="2" fill="#fff" />
        {wink ? <path d="M112 73 q8 -6 16 0" stroke="#2B1F4A" strokeWidth="4" fill="none" strokeLinecap="round" />
          : <><ellipse cx="120" cy="72" rx="7" ry="7" fill="#2B1F4A" /><circle cx="122" cy="70" r="2" fill="#fff" /></>}
        <ellipse cx="100" cy="94" rx="10" ry="7" fill="#2B1F4A" />
        {open ? (
          <g>
            <ellipse cx="100" cy="114" rx="14" ry="11" fill="#6B1F2E" />
            <rect x="91" y="104" width="8" height="6" rx="2" fill="#fff" /><rect x="101" y="104" width="8" height="6" rx="2" fill="#fff" />
            <ellipse cx="100" cy={part === 'tongue' ? 123 + Math.abs(s) * 3 : 120} rx="8" ry={part === 'tongue' ? 7 : 4} fill="#FF7A9A" />
          </g>
        ) : <path d="M90 108 q10 10 20 0" stroke="#2B1F4A" strokeWidth="4" fill="none" strokeLinecap="round" />}
      </g>
      {ring && (
        <circle cx={ring[0]} cy={ring[1] + (part === 'leg' || part === 'foot' ? legUp : 0)} r={ring[2] + Math.abs(Math.sin(t * 3)) * 4}
          fill="none" stroke="#FFD23F" strokeWidth="5" strokeDasharray="10 7" />
      )}
    </svg>
  )
}
