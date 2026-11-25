/** Fit the complete name inside a tile, wrapping whole graphemes instead of truncating. */
export function layoutUsername(name: string, width: number, height: number, maxFontSize: number) {
  const characters = Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name), (part) => part.segment)
  const wrap = (fontSize: number) => {
    const lines: string[] = []
    let line = '', used = 0
    for (const character of characters) {
      const advance = fontSize * (/^[\x20-\x7e]$/.test(character) ? .62 : 1)
      if (line && used + advance > width) { lines.push(line); line = ''; used = 0 }
      line += character
      used += advance
    }
    lines.push(line)
    return lines
  }
  let fontSize = maxFontSize
  let lines = wrap(fontSize)
  while (fontSize > 1 && lines.length * fontSize * 1.2 > height) {
    fontSize = Math.max(1, fontSize - 1)
    lines = wrap(fontSize)
  }
  return { lines, fontSize, lineHeight: fontSize * 1.2 }
}
