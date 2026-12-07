import { useEffect, useRef, useState } from 'react'
import { login } from '@/api/auth.js'
import { ESCOMS } from '@/config/escoms.js'
import { Arrow, Eye } from './FormIcons.jsx'
import './LoginForm.css'

export default function LoginForm({ onType, onSuccess }) {
  const form = useRef(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [show, setShow] = useState(false)
  const [caps, setCaps] = useState(false)

  // The page is prerendered; submit unlocks once the code is attached.
  useEffect(() => setReady(true), [])

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const f = new FormData(form.current)
    const username = f.get('username').trim()
    const password = f.get('password')
    const found = {}
    if (!username) found.username = 'Enter your username.'
    if (!password) found.password = 'Enter your password.'
    setErrors(found)
    if (found.username || found.password) {
      form.current.elements[found.username ? 'username' : 'password'].focus()
      return
    }
    setBusy(true)
    try {
      const user = await login({ username, password })
      onSuccess(user)
    } catch (err) {
      setErrors({ form: err.message })
      setBusy(false)
      form.current?.elements.password.select()
    }
  }

  const clear = (name) => {
    onType()
    if (errors[name] || errors.form) setErrors((x) => ({ ...x, [name]: undefined, form: undefined }))
  }
  const watchCaps = (e) => setCaps(e.getModifierState?.('CapsLock') ?? false)

  return (
    <form ref={form} className={busy ? 'form busy' : 'form'} method="post" onSubmit={submit} noValidate>
      <h1>Sign in</h1>
      <div className="intro">
        <p>From all ESCOMs across Karnataka</p>
        <ul>{ESCOMS.map((q, i) => <li key={q.name} className={`e${i}`} style={{ '--tint': q.tint }}>{q.name}</li>)}</ul>
      </div>

      <div className="alert" role="alert">{errors.form}</div>

      <div className={`field ${errors.username ? 'bad' : ''}`}>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false"
          readOnly={busy} onInput={() => clear('username')} aria-invalid={!!errors.username} aria-describedby="username-note" />
        <p id="username-note" className="note">{errors.username}</p>
      </div>

      <div className={`field ${errors.password ? 'bad' : ''}`}>
        <label htmlFor="password">Password</label>
        <div className="wrap">
          <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password"
            readOnly={busy} onInput={() => clear('password')} onKeyDown={watchCaps} onKeyUp={watchCaps} onBlur={() => setCaps(false)}
            aria-invalid={!!errors.password} aria-describedby="password-note" />
          <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
            <Eye off={show} />
          </button>
        </div>
        <p id="password-note" className="note">{errors.password || (caps && 'Caps Lock is on.')}</p>
      </div>

      <button className="go" type="submit" disabled={!ready} aria-disabled={busy}>
        <span>{busy ? 'Signing in…' : 'Sign in'}</span>
        {!busy && <Arrow />}
      </button>
    </form>
  )
}
