import { useId } from 'react'
import type { Mood, SceneKind } from '../data/episodes'

/**
 * Painted backgrounds for the Watch episodes, drawn in SVG (no image files).
 * Everything that moves is computed from `t` (seconds), so a paused or scrubbed
 * episode shows exactly the same picture every time. `still` freezes it (reduced motion).
 */
export function Scenery({ kind, mood, t, still = false }: { kind: SceneKind; mood?: Mood; t: number; still?: boolean }) {
  const id = useId().replace(/:/g, '')
  const tt = still ? 0 : t
  const indoor = kind === 'room' || kind === 'kitchen' || kind === 'classroom' || kind === 'lab'
  const night = mood === 'night'
  const dark = mood === 'storm' || mood === 'rain' || mood === 'cloud'
  const sky = night ? ['#1B1650', '#3B3486'] : mood === 'storm' ? ['#4A5468', '#7C8799'] : dark ? ['#8FA6BF', '#C9D6E3'] : mood === 'snow' ? ['#BFD9F2', '#EEF5FC'] : ['#6EC6FF', '#D4F0FF']
  const flash = mood === 'storm' && !still && tt % 3 < 0.12

  if (kind === 'underwater') return <Underwater id={id} t={tt} />

  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      {indoor ? <Indoor kind={kind} id={id} night={night} t={tt} /> : (
        <>
          <rect width="1600" height="900" fill={`url(#${id}sky)`} style={{ transition: 'fill 600ms' }} />
          {night ? <NightSky t={tt} /> : !dark && <Sun t={tt} />}
          <Clouds t={tt} speed={mood === 'wind' ? 140 : 18} grey={dark} />
          <Ground kind={kind} night={night} t={tt} />
        </>
      )}
      {(mood === 'rain' || mood === 'storm') && <Rain t={tt} />}
      {mood === 'snow' && <Snow t={tt} />}
      {mood === 'wind' && <Leaves t={tt} />}
      {flash && <rect width="1600" height="900" fill="#fff" opacity="0.55" />}
    </svg>
  )
}

const wrap = (v: number, m: number) => ((v % m) + m) % m

function Sun({ t }: { t: number }) {
  return (
    <g transform="translate(1360 150)">
      <g transform={`rotate(${t * 8})`}>
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="-6" y="-118" width="12" height="34" rx="6" fill="#FFD84D" transform={`rotate(${i * 30})`} />)}
      </g>
      <circle r="72" fill="#FFD23F" /><circle r="72" fill="#FFE98A" opacity=".45" transform="translate(-14 -14) scale(.7)" />
    </g>
  )
}

function NightSky({ t }: { t: number }) {
  const stars = [[120, 90], [300, 180], [520, 70], [700, 160], [880, 60], [1040, 200], [1200, 90], [1480, 220], [260, 300], [980, 320], [620, 280]]
  return (
    <g>
      {stars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4 + (i % 3)} fill="#FFF7C2" opacity={0.55 + 0.45 * Math.abs(Math.sin(t * 1.5 + i))} />)}
      <g transform="translate(1340 160)"><circle r="70" fill="#FFF3B0" /><circle r="62" cx="34" cy="-18" fill="#2A2470" /></g>
    </g>
  )
}

function Clouds({ t, speed, grey }: { t: number; speed: number; grey: boolean }) {
  const fill = grey ? '#E4E8EF' : '#fff'
  return (
    <g fill={fill} opacity={grey ? 0.95 : 0.92}>
      {[[0, 140, 1], [700, 90, 0.8], [1250, 230, 0.65]].map(([off, y, s], i) => {
        const x = wrap(off + t * speed * (1 + i * 0.3), 2000) - 220
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s * (grey ? 1.4 : 1)})`}>
            <ellipse cx="0" cy="0" rx="120" ry="44" /><ellipse cx="-50" cy="-26" rx="60" ry="48" /><ellipse cx="40" cy="-38" rx="70" ry="58" />
          </g>
        )
      })}
    </g>
  )
}

function Ground({ kind, night, t }: { kind: SceneKind; night: boolean; t: number }) {
  const far = night ? '#2E5D4B' : kind === 'jungle' ? '#3E9B55' : '#8FD694'
  const near = night ? '#24483A' : kind === 'jungle' ? '#2F7F45' : kind === 'stadium' ? '#4CB85F' : '#6CC870'
  return (
    <g>
      <path d="M0 560 Q 260 430 520 540 T 1040 520 T 1600 500 V 900 H 0 Z" fill={far} />
      {kind === 'town' && <Town night={night} />}
      {kind === 'stadium' && <Stands />}
      <path d="M0 650 Q 400 590 800 640 T 1600 620 V 900 H 0 Z" fill={near} />
      {kind === 'town' && <Road />}
      {kind === 'lake' && <Lake t={t} />}
      {kind === 'garden' && <Garden />}
      {kind === 'market' && <Market />}
      {kind === 'jungle' && <Jungle t={t} />}
      {kind === 'stadium' && <Field />}
      {(kind === 'meadow' || kind === 'garden' || kind === 'sky' || kind === 'lake') && <Flowers t={t} />}
      {(kind === 'meadow' || kind === 'lake' || kind === 'sky') && <Tree x={180} y={640} t={t} />}
    </g>
  )
}

function Tree({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.sin(t * 0.8) * 1.5})`}>
      <rect x="-18" y="-160" width="36" height="170" rx="12" fill="#8B5A2B" />
      <circle cx="0" cy="-200" r="110" fill="#3FAE5A" /><circle cx="-70" cy="-150" r="70" fill="#4CC26B" /><circle cx="70" cy="-160" r="80" fill="#4CC26B" />
    </g>
  )
}

function Flowers({ t }: { t: number }) {
  const spots = [[420, 760, '#FF7AB6'], [560, 820, '#FFD23F'], [900, 780, '#FFFFFF'], [1120, 840, '#FF8A3D'], [1320, 770, '#B98CFF'], [1500, 830, '#FF7AB6'], [760, 860, '#FFD23F']] as const
  return (
    <g>
      {spots.map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(t * 1.2 + i) * 6})`}>
          <rect x="-2" y="0" width="4" height="34" fill="#2F8F46" />
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} r="9" cx={Math.cos((a * Math.PI) / 180) * 11} cy={Math.sin((a * Math.PI) / 180) * 11} fill={c} />)}
          <circle r="7" fill="#FFB000" />
        </g>
      ))}
    </g>
  )
}

function Lake({ t }: { t: number }) {
  return (
    <g>
      <ellipse cx="1050" cy="720" rx="460" ry="90" fill="#4FB3E8" />
      <ellipse cx="1050" cy="705" rx="420" ry="60" fill="#7FD0F5" opacity=".6" />
      {[0, 1, 2].map((i) => <ellipse key={i} cx={900 + i * 140} cy={720 + (i % 2) * 18} rx={40 + 20 * Math.abs(Math.sin(t + i))} ry="6" fill="none" stroke="#fff" strokeWidth="4" opacity=".7" />)}
      {[650, 680, 1450, 1480].map((x, i) => <path key={i} d={`M${x} 760 q ${Math.sin(t + i) * 8} -70 0 -130`} stroke="#3D8B3D" strokeWidth="8" fill="none" />)}
    </g>
  )
}

function Garden() {
  return (
    <g>
      {[700, 770, 840].map((y) => <rect key={y} x="0" y={y} width="1600" height="26" rx="13" fill="#9C6B3E" opacity=".55" />)}
      {Array.from({ length: 17 }).map((_, i) => <rect key={i} x={i * 100 + 10} y="560" width="22" height="110" rx="6" fill="#F5E6C8" />)}
      <rect x="0" y="590" width="1600" height="16" fill="#E9D5AE" /><rect x="0" y="630" width="1600" height="16" fill="#E9D5AE" />
    </g>
  )
}

function Market() {
  const stall = (x: number, c: string) => (
    <g transform={`translate(${x} 430)`}>
      <rect x="10" y="60" width="380" height="170" fill="#F5E6C8" />
      {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${i * 50} 0 h50 v70 q-25 26 -50 0 z`} fill={i % 2 ? '#fff' : c} />)}
      <rect x="0" y="200" width="400" height="40" rx="8" fill="#B07A45" />
    </g>
  )
  return <g>{stall(820, '#F0524F')}{stall(1220, '#3BA7F5')}</g>
}

function Jungle({ t }: { t: number }) {
  const palm = (x: number, s: number, i: number) => (
    <g transform={`translate(${x} 680) scale(${s})`}>
      <path d="M0 0 q 20 -200 -10 -360" stroke="#8B5A2B" strokeWidth="26" fill="none" />
      <g transform={`translate(-10 -360) rotate(${Math.sin(t + i) * 4})`} fill="#2F9E44">
        {[-150, -110, -70, -30, 10].map((a) => <ellipse key={a} rx="120" ry="26" cx="90" transform={`rotate(${a})`} />)}
      </g>
    </g>
  )
  return <g>{palm(1450, 1, 0)}{palm(260, 0.85, 1)}{palm(1180, 0.7, 2)}</g>
}

function Town({ night }: { night: boolean }) {
  const houses = [[640, 300, '#FFB4A2'], [800, 380, '#A0C4FF'], [960, 260, '#FDFFB6'], [1120, 340, '#CAFFBF'], [1280, 290, '#FFC6FF'], [1440, 360, '#BDB2FF']] as const
  return (
    <g>
      {houses.map(([x, h, c], i) => (
        <g key={i} transform={`translate(${x} ${640 - h})`}>
          <rect width="150" height={h} fill={c} stroke="#2B1F4A" strokeOpacity=".08" strokeWidth="4" />
          {Array.from({ length: Math.floor(h / 80) }).map((_, r) => [24, 86].map((wx) => <rect key={`${r}-${wx}`} x={wx} y={24 + r * 80} width="40" height="46" rx="6" fill={night ? '#FFE27A' : '#fff'} opacity=".9" />))}
        </g>
      ))}
    </g>
  )
}

function Road() {
  return (
    <g>
      <rect x="0" y="790" width="1600" height="110" fill="#5C5470" />
      {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={i * 190 + 20} y="840" width="100" height="12" rx="6" fill="#FFE27A" />)}
    </g>
  )
}

function Stands() {
  return (
    <g>
      <rect x="0" y="380" width="1600" height="240" fill="#6B5FAF" />
      {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 32 }).map((_, i) => (
        <rect key={`${r}-${i}`} x={i * 50 + 6} y={400 + r * 44} width="38" height="24" rx="6" fill={['#FF6D69', '#FFD23F', '#5CB9FA', '#62D17F'][(i + r) % 4]} />
      )))}
      {[200, 800, 1400].map((x) => <g key={x}><rect x={x} y="250" width="8" height="130" fill="#fff" /><path d={`M${x + 8} 252 h80 l-20 26 l20 26 h-80z`} fill="#FF6D69" /></g>)}
    </g>
  )
}

function Field() {
  return (
    <g stroke="#fff" strokeWidth="8" fill="none" opacity=".85">
      <rect x="80" y="660" width="1440" height="220" />
      <line x1="800" y1="660" x2="800" y2="880" /><ellipse cx="800" cy="770" rx="110" ry="50" />
    </g>
  )
}

function Indoor({ kind, id, night, t }: { kind: SceneKind; id: string; night: boolean; t: number }) {
  const wall = kind === 'kitchen' ? '#FFF4DA' : kind === 'classroom' ? '#E7F5E9' : kind === 'lab' ? '#DDF3F7' : '#FCE8F1'
  return (
    <g>
      <rect width="1600" height="900" fill={wall} />
      {kind === 'kitchen'
        ? Array.from({ length: 16 }).map((_, i) => <line key={i} x1={i * 100} y1="0" x2={i * 100} y2="640" stroke="#F1DDB0" strokeWidth="4" />)
        : <g fill="#fff" opacity=".6">{Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i % 10) * 170 + 60} cy={Math.floor(i / 10) * 160 + 70} r="10" />)}</g>}
      {/* window: shows the sky, or night */}
      <g transform="translate(1120 90)">
        <rect width="360" height="280" rx="16" fill="#fff" />
        <rect x="16" y="16" width="328" height="248" rx="8" fill={night ? '#1B1650' : `url(#${id}sky)`} />
        {night ? <><circle cx="250" cy="90" r="40" fill="#FFF3B0" /><circle cx="80" cy="70" r="5" fill="#FFF7C2" /><circle cx="150" cy="200" r="4" fill="#FFF7C2" /></>
          : <g fill="#fff"><ellipse cx={wrap(80 + t * 12, 420) - 30} cy="100" rx="60" ry="22" /></g>}
        <rect x="174" y="16" width="12" height="248" fill="#fff" /><rect x="16" y="134" width="328" height="12" fill="#fff" />
      </g>
      {kind === 'classroom' && <g transform="translate(140 90)"><rect width="760" height="360" rx="18" fill="#8B5A2B" /><rect x="20" y="20" width="720" height="320" rx="10" fill="#2F6B4F" /><text x="380" y="210" textAnchor="middle" fontSize="120" fill="#fff" opacity=".85" fontFamily="Fredoka, ui-rounded, sans-serif">A B C</text></g>}
      {kind === 'lab' && <g transform="translate(140 140)">{[0, 1].map((r) => <g key={r} transform={`translate(0 ${r * 170})`}><rect y="120" width="760" height="18" fill="#9C6B3E" />{[60, 220, 380, 540, 680].map((x, i) => <g key={x} transform={`translate(${x} 120)`}><path d="M-20 0 v-70 h40 v70 z" fill={['#7FD0F5', '#FF8FC7', '#B7F07A', '#FFD23F', '#B98CFF'][(i + r) % 5]} opacity=".9" /><rect x="-26" y="-86" width="52" height="16" rx="6" fill="#fff" /></g>)}</g>)}</g>}
      {kind === 'room' && <g transform="translate(200 120)"><rect width="300" height="220" rx="14" fill="#FFC83D" /><rect x="18" y="18" width="264" height="184" rx="8" fill="#BDE7FF" /><path d="M18 202 L120 90 L190 160 L230 120 L282 202 Z" fill="#62D17F" /><circle cx="220" cy="70" r="24" fill="#FFD23F" /></g>}
      {kind === 'kitchen' && <g><rect x="0" y="560" width="1600" height="40" fill="#C98A4B" /><rect x="0" y="600" width="1600" height="40" fill="#E9B77F" /></g>}
      {/* floor */}
      <rect x="0" y="640" width="1600" height="260" fill={kind === 'lab' || kind === 'kitchen' ? '#D9D2E6' : '#D9A066'} />
      {kind === 'lab' || kind === 'kitchen'
        ? Array.from({ length: 9 }).map((_, i) => <line key={i} x1={i * 200} y1="640" x2={i * 200 - 120} y2="900" stroke="#C4BBD6" strokeWidth="4" />)
        : Array.from({ length: 5 }).map((_, i) => <line key={i} x1="0" y1={680 + i * 50} x2="1600" y2={680 + i * 50} stroke="#C68A50" strokeWidth="4" />)}
      {kind === 'room' && <ellipse cx="800" cy="800" rx="520" ry="70" fill="#B98CFF" opacity=".45" />}
    </g>
  )
}

function Underwater({ id, t }: { id: string; t: number }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4FC3F7" /><stop offset="1" stopColor="#0B6FA4" /></linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id}sea)`} />
      {[200, 600, 1000, 1400].map((x, i) => <polygon key={x} points={`${x - 60},0 ${x + 60},0 ${x + 200},900 ${x - 40},900`} fill="#fff" opacity={0.06 + 0.04 * Math.sin(t + i)} />)}
      <path d="M0 760 Q 400 700 800 760 T 1600 740 V 900 H 0 Z" fill="#F3D9A4" />
      {[120, 330, 1280, 1490].map((x, i) => <path key={x} d={`M${x} 800 q ${Math.sin(t * 1.3 + i) * 30} -90 0 -180 q ${-Math.sin(t * 1.3 + i) * 30} -90 0 -170`} stroke="#2FA36B" strokeWidth="22" strokeLinecap="round" fill="none" />)}
      {Array.from({ length: 9 }).map((_, i) => {
        const y = 900 - wrap(t * (60 + i * 8) + i * 130, 1000)
        return <circle key={i} cx={150 + i * 160 + Math.sin(t * 2 + i) * 14} cy={y} r={6 + (i % 3) * 4} fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
      })}
    </svg>
  )
}

function Rain({ t }: { t: number }) {
  return (
    <g stroke="#4F7FBF" strokeWidth="5" strokeLinecap="round" opacity=".75">
      {Array.from({ length: 40 }).map((_, i) => {
        const x = (i * 97) % 1600
        const y = wrap(t * 700 + i * 53, 1000) - 60
        return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 40} />
      })}
    </g>
  )
}

function Snow({ t }: { t: number }) {
  return (
    <g fill="#fff">
      {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 83) % 1600 + Math.sin(t + i) * 20} cy={wrap(t * 90 + i * 61, 960) - 30} r={5 + (i % 3) * 3} />)}
      <path d="M0 700 Q 400 650 800 700 T 1600 690 V 900 H 0 Z" fill="#fff" opacity=".85" />
    </g>
  )
}

function Leaves({ t }: { t: number }) {
  return (
    <g>
      {Array.from({ length: 10 }).map((_, i) => (
        <ellipse key={i} rx="16" ry="8" fill={i % 2 ? '#F08A24' : '#E8A317'}
          transform={`translate(${wrap(t * 420 + i * 170, 1800) - 100} ${200 + ((i * 71) % 400) + Math.sin(t * 3 + i) * 40}) rotate(${t * 200 + i * 40})`} />
      ))}
    </g>
  )
}
