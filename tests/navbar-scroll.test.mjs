import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextNavbarScroll } from '../src/lib/navbarScroll.ts'

const start = () => ({ position: 0, direction: 0, travel: 0, hidden: false })
const scroll = (positions, initial = start()) => positions.reduce((state, y) => nextNavbarScroll(state, y), initial)

test('four pixels of upward content movement hide the navbar even near the top', () => {
  assert.equal(scroll([1, 2, 3]).hidden, false)
  assert.equal(scroll([1, 2, 3, 4]).hidden, true)
})
test('four pixels in the opposite direction reveal the navbar', () => {
  const hidden = scroll([100, 250])
  assert.equal(scroll([249, 248, 247], hidden).hidden, true)
  assert.equal(scroll([249, 248, 247, 246], hidden).hidden, false)
})
test('jitter does not toggle visibility; directional travel resets on reversal', () => {
  const hidden = scroll([100, 250])
  assert.equal(scroll([249, 250, 249, 250, 248], hidden).hidden, true)
  assert.equal(scroll([249, 250, 249, 250, 248, 246], hidden).hidden, false)
})
test('returning to the top always shows the navbar', () => {
  assert.equal(scroll([100, 250, 0]).hidden, false)
})
test('after revealing, another four pixels hide it again', () => {
  const revealed = scroll([100, 96])
  assert.equal(revealed.hidden, false)
  assert.equal(scroll([97, 98, 99], revealed).hidden, false)
  assert.equal(scroll([97, 98, 99, 100], revealed).hidden, true)
})
