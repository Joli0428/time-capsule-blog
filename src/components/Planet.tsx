// Figma: Planet / 0–3 submissions — a flat lilac planet with one hexagon tile per submission.
// Drawn as SVG so the number of tiles follows the data. A three.js version can replace this
// component later without touching the pages (same props).

import { layoutUsername } from '../lib/username'

export type Tile = {
  key: string
  label: string
  tone: 'self' | 'blush' | 'white'
  onClick?: () => void
}

const W = 121.244 // hexagon width  (Figma Hex / A)
const H = 140 // hexagon height
const ROW = 105 // vertical distance between rows of a pointy-top honeycomb
const CENTER = { x: 200, y: 190 } // planet centre inside the 400 × 410 Figma frame

// Honeycomb cells in axial coordinates (q, r), in the order tiles are placed.
// The first three match the Figma layout: top, bottom-left, bottom-right.
const CELLS: [number, number][] = [
  [0, 0], [-1, 1], [0, 1], [1, 0], [-1, 0], [1, -1], [0, -1],
  [-1, 2], [0, 2], [1, 1], [2, 0], [2, -1], [1, -2], [0, -2], [-1, -1], [-2, 1], [-2, 2], [-2, 0], [2, -2],
]

const FILL = { self: 'var(--tile-lilac)', blush: 'var(--tile-blush)', white: 'var(--surface)' }

function hexPoints(cx: number, cy: number, s: number) {
  const w = (W / 2) * s
  const h = (H / 2) * s
  return [
    [cx, cy - h], [cx + w, cy - h / 2], [cx + w, cy + h / 2],
    [cx, cy + h], [cx - w, cy + h / 2], [cx - w, cy - h / 2],
  ].map((p) => p.join(',')).join(' ')
}

export default function Planet({ tiles, size = 400 }: { tiles: Tile[]; size?: number }) {
  const shown = tiles.slice(0, CELLS.length)
  const scale = shown.length > 7 ? 0.6 : 1
  const raw = shown.map((_, i) => {
    const [q, r] = CELLS[i]
    return { x: W * scale * (q + r / 2), y: ROW * scale * r }
  })
  // centre the cluster on the planet
  const cx = raw.length ? raw.reduce((a, p) => a + p.x, 0) / raw.length : 0
  const cy = raw.length ? raw.reduce((a, p) => a + p.y, 0) / raw.length : 0
  const pos = raw.map((p) => ({ x: CENTER.x + p.x - cx, y: CENTER.y + p.y - cy }))

  return (
    <svg width={size} height={(size * 410) / 400} viewBox="0 0 400 410" role="img"
      aria-label={`星球，${shown.length} 則投稿`}>
      {/* raised silhouette (offset shadow) + sphere */}
      <circle cx={200} cy={197} r={180} fill="var(--planet-shadow)" />
      <circle cx={200} cy={190} r={178.7} fill="var(--action-primary)" stroke="var(--planet-outline)" strokeWidth={2.6} />
      {/* moon-surface craters */}
      <circle cx={82.5} cy={87.5} r={14.5} fill="var(--planet-crater)" />
      <circle cx={320.5} cy={93.5} r={9.5} fill="var(--planet-crater)" />
      <circle cx={108} cy={308} r={8} fill="var(--planet-crater)" />

      {shown.map((t, i) => {
        const name = layoutUsername(t.label, W * .76 * scale, H * .6 * scale, 22 * scale)
        return (
        <g
          key={t.key}
          className={t.onClick ? 'hex hex--clickable' : 'hex'}
          onClick={t.onClick}
          role={t.onClick ? 'button' : undefined}
          tabIndex={t.onClick ? 0 : undefined}
          onKeyDown={(e) => { if (t.onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.onClick() } }}
          aria-label={t.onClick ? `開啟 ${t.label} 的投稿` : t.label}
        >
          <polygon points={hexPoints(pos[i].x, pos[i].y, scale)} fill={FILL[t.tone]}
            stroke="var(--text-primary)" strokeWidth={1.2} strokeLinejoin="round" />
          <text x={pos[i].x} y={pos[i].y} textAnchor="middle" dominantBaseline="central"
            fontSize={name.fontSize} fill="var(--text-primary)" fontFamily="var(--font-family)">
            {name.lines.map((line, index) => <tspan key={index} x={pos[i].x}
              y={pos[i].y + (index - (name.lines.length - 1) / 2) * name.lineHeight}>{line}</tspan>)}
          </text>
        </g>
      )})}
    </svg>
  )
}
