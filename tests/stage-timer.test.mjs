import { test } from 'node:test'
import assert from 'node:assert/strict'
import { subscribeStageChanges } from '../src/lib/stageTimer.ts'
import { getStage } from '../src/lib/stage.ts'

const epoch = Date.parse('2026-11-25T12:00:00Z')
const iso = (offset) => new Date(epoch + offset).toISOString()

test('default clock calls browser timers without an incompatible receiver', (t) => {
  let scheduled = 0, cleared = 0
  t.mock.method(globalThis, 'setTimeout', function (callback, delay) {
    // Window timers reject a plain object as their receiver (Illegal invocation).
    assert.ok(this === undefined || this === globalThis, 'invalid setTimeout receiver')
    assert.equal(typeof callback, 'function')
    assert.ok(delay > 0)
    scheduled++
    return 42
  })
  t.mock.method(globalThis, 'clearTimeout', function (id) {
    assert.ok(this === undefined || this === globalThis, 'invalid clearTimeout receiver')
    assert.equal(id, 42)
    cleared++
  })
  const now = Date.now()
  const timer = subscribeStageChanges([{
    deadline_at: new Date(now + 60_000).toISOString(),
    unlock_at: new Date(now + 120_000).toISOString(),
  }], () => {})
  timer.refresh()
  timer.dispose()
  assert.equal(scheduled, 2)
  assert.equal(cleared, 2)
})

function fakeClock() {
  let now = epoch, sequence = 0
  const timers = new Map()
  return {
    now: () => now,
    setTimeout(callback, delay) { const id = ++sequence; timers.set(id, { callback, at: now + delay }); return id },
    clearTimeout(id) { timers.delete(id) },
    pending: () => [...timers.values()],
    jump(offset) { now = epoch + offset },
    advance(offset) {
      const target = epoch + offset
      while (true) {
        const next = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0]
        if (!next) break
        now = next[1].at; timers.delete(next[0]); next[1].callback()
      }
      now = target
    },
  }
}

test('updates at deadline and unlock, then stops scheduling', () => {
  const clock = fakeClock(), stages = []
  const capsule = { deadline_at: iso(1000), unlock_at: iso(2000) }
  subscribeStageChanges([capsule], () => stages.push(getStage(capsule.deadline_at, capsule.unlock_at, new Date(clock.now()))), clock)
  clock.advance(999); assert.deepEqual(stages, [])
  clock.advance(1000); assert.deepEqual(stages, ['waiting'])
  clock.advance(2000); assert.deepEqual(stages, ['waiting', 'unlocked'])
  assert.equal(clock.pending().length, 0)
})
test('uses one timer for multiple planets, including simultaneous boundaries', () => {
  const clock = fakeClock(), calls = []
  subscribeStageChanges([{ deadline_at: iso(1000), unlock_at: iso(3000) }, { deadline_at: iso(1000), unlock_at: iso(2000) }], () => calls.push(clock.now() - epoch), clock)
  assert.equal(clock.pending().length, 1)
  clock.advance(3000)
  assert.deepEqual(calls, [1000, 2000, 3000])
})
test('resynchronizes after a background tab missed both boundaries', () => {
  const clock = fakeClock(), stages = []
  const capsule = { deadline_at: iso(1000), unlock_at: iso(2000) }
  const timer = subscribeStageChanges([capsule], () => stages.push(getStage(capsule.deadline_at, capsule.unlock_at, new Date(clock.now()))), clock)
  clock.jump(5000); timer.refresh()
  assert.deepEqual(stages, ['unlocked'])
  assert.equal(clock.pending().length, 0)
})
test('cleanup prevents updates after leaving the list', () => {
  const clock = fakeClock(); let calls = 0
  const timer = subscribeStageChanges([{ deadline_at: iso(1000), unlock_at: iso(2000) }], () => calls++, clock)
  timer.dispose(); timer.refresh(); clock.advance(5000)
  assert.equal(calls, 0)
  assert.equal(clock.pending().length, 0)
})
test('handles empty or unlocked lists without starting timers', () => {
  const clock = fakeClock()
  for (const capsules of [[], [{ deadline_at: iso(-2000), unlock_at: iso(-1000) }]]) {
    subscribeStageChanges(capsules, () => assert.fail('unexpected update'), clock)
  }
  assert.equal(clock.pending().length, 0)
})
test('caps long timeouts and re-arms without treating a distant boundary as passed', () => {
  const clock = fakeClock(), limit = 2 ** 31 - 1
  subscribeStageChanges([{ deadline_at: iso(limit + 1000), unlock_at: iso(limit + 2000) }], () => {}, clock)
  assert.equal(clock.pending()[0].at - epoch, limit)
  clock.advance(limit)
  assert.equal(clock.pending()[0].at - clock.now(), 1000)
})
