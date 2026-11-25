import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import Modal from '../../components/Modal'
import { Field } from '../../components/Field'
import { toMessage } from '../../lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Errors = { email?: string; password?: string; form?: string }

/** US2 Log in — Figma: Overlay / login, Overlay / loginError */
export default function LoginDialog({ onClose, onSwitch, notice }: { onClose: () => void; onSwitch: () => void; notice?: string }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    const e: Errors = {}
    if (!email.trim()) e.email = '請輸入電子郵件'
    else if (!EMAIL_RE.test(email.trim())) e.email = '電子郵件格式不正確'
    if (!password) e.password = '請輸入密碼'
    setErrors(e)
    if (Object.keys(e).length) return

    setPending(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setPending(false)
    if (error) {
      setErrors({ form: toMessage(error) })
      return
    }
    navigate('/overview', { replace: true })
  }

  return (
    <Modal title="登入" onClose={onClose}>
      {notice && <p className="notice">{notice}</p>}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="電子郵件" type="email" autoComplete="email" placeholder="電子郵件"
          value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field label="密碼" type="password" autoComplete="current-password" placeholder="輸入密碼"
          value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {errors.form && <p className="field__error">{errors.form}</p>}
        <div className="dialog__actions">
          <button className="btn btn--primary" type="submit" disabled={pending}>
            {pending ? '登入中…' : '登入'}
          </button>
        </div>
        <p className="form-note" style={{ marginTop: 24 }}>
          還沒有帳號？{' '}
          <button type="button" style={{ border: 0, background: 'none', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={onSwitch}>註冊</button>
        </p>
      </form>
    </Modal>
  )
}
