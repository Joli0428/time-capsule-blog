import { useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Common = { label: string; error?: string }

/** Figma: Control / Field — label, rounded input, error text under it. */
export function Field({ label, error, id, type, className = '', ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const fieldId = id ?? `f-${label}`
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const field = <input id={fieldId} type={password && visible ? 'text' : type}
    className={`field__input${error ? ' field__input--invalid' : ''}${password ? ' field__input--password' : ''} ${className}`}
    aria-invalid={!!error} aria-describedby={error ? `${fieldId}-error` : undefined} {...input} />
  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      {password ? <div className="password-field">
        {field}
        <button type="button" className="password-field__toggle" disabled={input.disabled}
          aria-label={visible ? '隱藏密碼' : '顯示密碼'} aria-pressed={visible} aria-controls={fieldId}
          title={visible ? '隱藏密碼' : '顯示密碼'}
          onMouseDown={(e) => e.preventDefault()} onClick={() => setVisible((value) => !value)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div> : field}
      <AnimatePresence initial={false}>
        {error && <motion.span key="error" id={`${fieldId}-error`} className="field__error" role="alert"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{error}</motion.span>}
      </AnimatePresence>
    </div>
  )
}

/** Figma: Control / Textarea */
export function TextAreaField({ label, error, id, ...input }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fieldId = id ?? `f-${label}`
  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} className={`field__input${error ? ' field__input--invalid' : ''}`} aria-invalid={!!error} aria-describedby={error ? `${fieldId}-error` : undefined} {...input} />
      <AnimatePresence initial={false}>
        {error && <motion.span key="error" id={`${fieldId}-error`} className="field__error" role="alert"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{error}</motion.span>}
      </AnimatePresence>
    </div>
  )
}
