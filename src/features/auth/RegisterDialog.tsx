import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import Modal from '../../components/Modal'
import { Field } from '../../components/Field'
import { toMessage } from '../../lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Errors = { email?: string; username?: string; password?: string; form?: string }

/** US1 Sign up — Figma: Overlay / register, Overlay / authError */
export default function RegisterDialog({ onClose, onSwitch }: { onClose: () => void; onSwitch: (notice?: string) => void }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)

  function validate(): Errors {
    const e: Errors = {}
    if (!email.trim()) e.email = '請輸入電子郵件'
    else if (!EMAIL_RE.test(email.trim())) e.email = '電子郵件格式不正確'
    if (!username.trim()) e.username = '使用者名稱不能空白'
    else if (username.trim().length > 50) e.username = '使用者名稱最多 50 個字'
    if (!password) e.password = '請輸入密碼'
    else if (password.length < 6) e.password = '密碼至少需要 6 個字元'
    return e
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    setPending(true)

    // 1. A taken username would make signUp fail with a generic message, so check first.
    const { data: available, error: checkError } = await supabase.rpc('is_username_available', {
      p_username: username.trim(),
    })
    if (checkError) {
      setPending(false)
      setErrors({ form: toMessage(checkError) })
      return
    }
    if (!available) {
      setPending(false)
      setErrors({ username: '此使用者名稱已被使用' })
      return
    }

    // 2. Supabase Auth keeps the password; a trigger copies email + username into app_user.
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim() } },
    })
    setPending(false)
    if (error) {
      const msg = toMessage(error)
      setErrors(msg === '此電子郵件已被使用' ? { email: msg } : { form: msg })
      return
    }
    // Supabase returns a user with no identities when the email already exists (and email
    // confirmation is on), instead of an error.
    if (data.user && data.user.identities?.length === 0) {
      setErrors({ email: '此電子郵件已被使用' })
      return
    }
    if (data.session) {
      navigate('/overview', { replace: true })
    } else {
      onSwitch('註冊成功！請先到信箱點擊確認連結，再回來登入。')
    }
  }

  return (
    <Modal title="註冊帳號" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <Field label="電子郵件" type="email" autoComplete="email" placeholder="電子郵件"
          value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field label="使用者名稱" autoComplete="username" placeholder="其他人看到的名字" maxLength={50}
          value={username} onChange={(e) => setUsername(e.target.value)} error={errors.username} />
        <Field label="密碼" type="password" autoComplete="new-password" placeholder="至少 6 個字元"
          value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {errors.form && <p className="field__error">{errors.form}</p>}
        <div className="dialog__actions">
          <button className="btn btn--primary" type="submit" disabled={pending}>
            {pending ? '註冊中…' : '註冊'}
          </button>
        </div>
        <p className="form-note" style={{ marginTop: 24 }}>
          已經有帳號了？{' '}
          <button type="button" className="btn--ghost" style={{ border: 0, background: 'none', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => onSwitch()}>登入</button>
        </p>
      </form>
    </Modal>
  )
}
