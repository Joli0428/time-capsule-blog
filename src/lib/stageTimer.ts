import { msUntilNextStage } from './stage.ts'

type TimedCapsule = { deadline_at: string; unlock_at: string }
type Clock = {
  now: () => number
  setTimeout: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>
  clearTimeout: (timer: ReturnType<typeof setTimeout>) => void
}

/** One timer for the nearest boundary across the entire list; no polling or refetching. */
export function subscribeStageChanges(capsules: TimedCapsule[], onChange: () => void,
  clock: Clock = {
    now: () => Date.now(),
    // Native Window timers cannot be called with `clock` as their receiver.
    setTimeout: (callback, delay) => globalThis.setTimeout(callback, delay),
    clearTimeout: (timer) => globalThis.clearTimeout(timer),
  }) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  function schedule() {
    if (timer !== undefined) clock.clearTimeout(timer)
    timer = undefined
    if (disposed) return
    const now = new Date(clock.now())
    const delays = capsules.map((capsule) => msUntilNextStage(capsule.deadline_at, capsule.unlock_at, now))
      .filter((delay): delay is number => delay !== null && Number.isFinite(delay) && delay > 0)
    if (delays.length) timer = clock.setTimeout(refresh, Math.min(...delays, 2 ** 31 - 1))
  }
  function refresh() {
    if (disposed) return
    onChange()
    schedule()
  }
  schedule()
  return {
    refresh,
    dispose() {
      disposed = true
      if (timer !== undefined) clock.clearTimeout(timer)
    },
  }
}
