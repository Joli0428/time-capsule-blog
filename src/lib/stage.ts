// Capsule (星球) stage is derived from time; the database stores no status column.
export type Stage = 'submitting' | 'waiting' | 'unlocked'

export const STAGE_LABEL: Record<Stage, string> = {
  submitting: '投稿中',
  waiting: '等待解鎖',
  unlocked: '已解鎖',
}

export function getStage(deadlineAt: string, unlockAt: string, now: Date = new Date()): Stage {
  const t = now.getTime()
  if (t < new Date(deadlineAt).getTime()) return 'submitting'
  if (t < new Date(unlockAt).getTime()) return 'waiting'
  return 'unlocked'
}

/** Milliseconds until the next stage boundary, or null once unlocked. */
export function msUntilNextStage(deadlineAt: string, unlockAt: string, now: Date = new Date()): number | null {
  const t = now.getTime()
  const d = new Date(deadlineAt).getTime()
  const u = new Date(unlockAt).getTime()
  if (t < d) return d - t
  if (t < u) return u - t
  return null
}

const taipei = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hour12: false,
})

/** Database times are UTC; show them in Taiwan time as 2026/12/01 23:59. */
export function formatTaipei(iso: string): string {
  const p = Object.fromEntries(taipei.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}/${p.month}/${p.day} ${p.hour}:${p.minute}`
}

/** ISO (UTC) -> value for <input type="datetime-local">, in Taiwan time. */
export function toTaipeiInput(iso: string): string {
  const p = Object.fromEntries(taipei.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** <input type="datetime-local"> value, read as Taiwan time -> ISO (UTC) for the database. */
export function fromTaipeiInput(value: string): string {
  return new Date(`${value}:00+08:00`).toISOString()
}
