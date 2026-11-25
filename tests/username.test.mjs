import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layoutUsername } from '../src/lib/username.ts'

test('keeps complete names, including maximum length and Unicode graphemes', () => {
  for (const name of ['fengyenchia', '我', '王小明的完整使用者名稱', 'a'.repeat(50), '陳'.repeat(50), '👩🏽‍💻'.repeat(10)]) {
    const result = layoutUsername(name, 92, 84, 22)
    assert.equal(result.lines.join(''), name)
    assert(result.lines.length * result.lineHeight <= 84)
    assert(!result.lines.some((line) => line.includes('…')))
  }
})
test('scales the whole label to fit small tiles', () => {
  const result = layoutUsername('完整使用者名稱'.repeat(5), 55, 50, 13)
  assert.equal(result.lines.join(''), '完整使用者名稱'.repeat(5))
  assert(result.lines.length * result.lineHeight <= 50)
})
