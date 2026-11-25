import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

type Common = { label: string; error?: string }

/** Figma: Control / Field — label, rounded input, error text under it. */
export function Field({ label, error, id, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const fieldId = id ?? `f-${label}`
  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      <input id={fieldId} className={`field__input${error ? ' field__input--invalid' : ''}`} {...input} />
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}

/** Figma: Control / Textarea */
export function TextAreaField({ label, error, id, ...input }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fieldId = id ?? `f-${label}`
  return (
    <div className="field">
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} className={`field__input${error ? ' field__input--invalid' : ''}`} {...input} />
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}
