import type { Tile } from '../components/Planet'

/** Tile colour per author: me = lilac, others alternate blush / white (as in Figma). */
export function toneFor(isSelf: boolean, otherIndex: number): Tile['tone'] {
  if (isSelf) return 'self'
  return otherIndex % 2 === 0 ? 'blush' : 'white'
}
