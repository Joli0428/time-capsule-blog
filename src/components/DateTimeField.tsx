import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import Modal from './Modal'
import calendarIcon from '../assets/figma/calendar.svg'
import arrowLeft from '../assets/figma/arrow-left.svg'
import arrowRight from '../assets/figma/arrow-right.svg'
import chevronDown from '../assets/figma/chevron-down.svg'
import { toTaipeiInput } from '../lib/stage'
import { AnimatePresence, motion } from 'motion/react'
import { useMotionSettings } from '../lib/motion'

const pad = (n: number) => String(n).padStart(2, '0')
const dateKey = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`

function TimeSelect({ label, value, count, onChange }: {
  label: string; value: number; count: number; onChange: (value: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(value)
  const list = useRef<HTMLDivElement>(null)
  const id = useId()
  const { duration, distance, ease } = useMotionSettings()
  useEffect(() => {
    if (open) list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])
  function onKey(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (e.key === 'Escape') return setOpen(false)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      setOpen(true)
      setActive((n) => (n + (e.key === 'ArrowDown' ? 1 : count - 1)) % count)
    }
    if (e.key === 'Home') { setOpen(true); setActive(0) }
    if (e.key === 'End') { setOpen(true); setActive(count - 1) }
    if (e.key === 'Enter' || e.key === ' ') {
      if (open) onChange(active)
      else setActive(value)
      setOpen(!open)
    }
  }
  return <div className="time-select" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button type="button" className="field__input time-select__trigger" aria-label={label}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      aria-activedescendant={open ? `${id}-${active}` : undefined}
      onKeyDown={onKey} onClick={() => { setActive(value); setOpen(!open) }}>
      {pad(value)}<img src={chevronDown} alt="" />
    </button>
    <AnimatePresence>
    {open && <motion.div ref={list} id={id} role="listbox" aria-label={label} className="time-select__options"
      initial={{ opacity: 0, y: distance / 2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: distance / 2 }}
      transition={{ duration, ease }}>
      {Array.from({ length: count }, (_, n) => <div id={`${id}-${n}`} role="option" aria-selected={n === active}
        key={n} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(n); setOpen(false) }}>
        {pad(n)}
      </div>)}
    </motion.div>}
    </AnimatePresence>
  </div>
}

function DateTimePicker({ value, min, validate, onApply, onClose }: {
  value: string; min?: string; validate?: (value: string) => string | undefined
  onApply: (value: string) => void; onClose: () => void
}) {
  const initial = value || min || toTaipeiInput(new Date().toISOString())
  const [day, setDay] = useState(initial.slice(0, 10))
  const [hour, setHour] = useState(Number(initial.slice(11, 13)))
  const [minute, setMinute] = useState(Number(initial.slice(14, 16)))
  const [month, setMonth] = useState(() => new Date(`${initial.slice(0, 7)}-01T00:00:00Z`))
  const [error, setError] = useState('')
  const { duration, distance, ease } = useMotionSettings()
  const grid = useRef<HTMLDivElement>(null)
  const year = month.getUTCFullYear()
  const m = month.getUTCMonth()
  const first = new Date(Date.UTC(year, m, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, m + 1, 0)).getUTCDate()
  const draft = `${day}T${pad(hour)}:${pad(minute)}`
  const changeMonth = (direction: number) => setMonth(new Date(Date.UTC(year, m + direction, 1)))
  const choose = (key: string) => { setDay(key); setError('') }
  const apply = () => {
    const message = min && draft < min ? '只能維持原本的時間或延後，不能提前。' : validate?.(draft)
    if (message) return setError(message)
    onApply(draft)
  }
  function onDayKey(e: KeyboardEvent<HTMLButtonElement>, d: number) {
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    if (shift === undefined) return
    e.preventDefault()
    const target = d + shift
    if (target >= 1 && target <= days) grid.current?.querySelector<HTMLButtonElement>(`[data-day="${target}"]:not(:disabled)`)?.focus()
  }
  return <Modal title="選擇日期與時間" onClose={onClose} className="dialog--picker">
    <div className="calendar__month">
      <button type="button" className="icon-btn icon-btn--back" aria-label="上個月" onClick={() => changeMonth(-1)}><img src={arrowLeft} alt="" /></button>
      <span aria-live="polite">{year} 年 {m + 1} 月</span>
      <button type="button" className="icon-btn icon-btn--forward" aria-label="下個月" onClick={() => changeMonth(1)}><img src={arrowRight} alt="" /></button>
    </div>
    <div className="calendar" ref={grid}>
      <div className="calendar__week" aria-hidden="true">{['日', '一', '二', '三', '四', '五', '六'].map((d) => <span key={d}>{d}</span>)}</div>
      <motion.div key={`${year}-${m}`} className="calendar__days" role="group" aria-label={`${year} 年 ${m + 1} 月`}
        initial={{ opacity: 0, x: distance / 2 }} animate={{ opacity: 1, x: 0 }} transition={{ duration, ease }}>
        {Array.from({ length: first }, (_, i) => <span key={`empty-${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1
          const key = dateKey(year, m, d)
          return <button type="button" key={key} data-day={d} className="calendar__day" aria-label={`${year} 年 ${m + 1} 月 ${d} 日`}
            aria-pressed={day === key} disabled={!!min && key < min.slice(0, 10)}
            onKeyDown={(e) => onDayKey(e, d)} onClick={() => choose(key)}><span>{d}</span></button>
        })}
      </motion.div>
    </div>
    <div className="calendar__time"><span>時間</span>
      <TimeSelect label="時" value={hour} count={24} onChange={setHour} /><span>：</span>
      <TimeSelect label="分" value={minute} count={60} onChange={setMinute} />
    </div>
    <p className="calendar__selection" aria-live="polite">{day.replaceAll('-', '/')} {pad(hour)}:{pad(minute)}</p>
    <div className="calendar__note">
      {error && <p className="field__error" role="alert">{error}</p>}
      <p className="form-note">投稿截止須早於解鎖；編輯時只能延後。</p>
    </div>
    <div className="dialog__actions">
      <button type="button" className="btn btn--secondary" onClick={onClose}>取消</button>
      <button type="button" className="btn btn--primary" onClick={apply}>套用</button>
    </div>
  </Modal>
}

export default function DateTimeField({ label, value, min, error, onChange, validate }: {
  label: string; value: string; min?: string; error?: string; onChange: (value: string) => void
  validate?: (value: string) => string | undefined
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return <div className="field">
    <label htmlFor={id} className="field__label">{label}</label>
    <button type="button" id={id} className={`field__input date-trigger${error ? ' field__input--invalid' : ''}`}
      aria-haspopup="dialog" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} onClick={() => setOpen(true)}>
      <span className={value ? undefined : 'muted'}>{value ? value.replaceAll('-', '/').replace('T', ' ') : '選擇日期與時間'}</span>
      <img src={calendarIcon} alt="" />
    </button>
    {error && <span id={`${id}-error`} className="field__error" role="alert">{error}</span>}
    <AnimatePresence>
    {open && <DateTimePicker key="picker" value={value} min={min} validate={validate} onClose={() => setOpen(false)}
      onApply={(next) => { onChange(next); setOpen(false) }} />}
    </AnimatePresence>
  </div>
}
