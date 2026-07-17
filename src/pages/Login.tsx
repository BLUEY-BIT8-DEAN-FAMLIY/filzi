import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import InstallButton from '../components/InstallButton'

const DL = 'https://github.com/BLUEY-BIT8-DEAN-FAMLIY/filzi/releases/latest/download/'

export default function Login() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, signInWithMagicLink } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setBusy(true)
    const err =
      mode === 'login'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password)
    setBusy(false)
    if (err) setError(err)
    else if (mode === 'signup') setInfo('נשלח אליך מייל לאימות החשבון (אם אימות מיילים מופעל)')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <img src={import.meta.env.BASE_URL + 'filzi.svg'} alt="FILZI" width={64} height={64} />
          <h1>FILZI</h1>
          <p>הדרייב שלך + העברת קבצים גדולים בקליק</p>
        </div>

        <button className="btn-google" onClick={signInWithGoogle}>
          <svg width="20" height="20" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.2 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
          </svg>
          התחברות עם Google
        </button>

        <div className="divider"><span>או עם אימייל</span></div>

        <form onSubmit={handleSubmit} className="login-form">
          <input
            type="email"
            placeholder="אימייל"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            dir="ltr"
          />
          <input
            type="password"
            placeholder="סיסמה"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            dir="ltr"
          />
          {error && <div className="alert alert-error">{error}</div>}
          {info && <div className="alert alert-info">{info}</div>}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'רק רגע…' : mode === 'login' ? 'התחברות' : 'הרשמה'}
          </button>
          <button
            type="button"
            className="btn-link"
            disabled={busy}
            onClick={async () => {
              if (!email) {
                setError('הזן אימייל כדי לקבל קישור התחברות')
                return
              }
              setError(null)
              setInfo(null)
              setBusy(true)
              const err = await signInWithMagicLink(email)
              setBusy(false)
              if (err) setError(err)
              else setInfo('נשלח אליך קישור התחברות למייל ✨')
            }}
          >
            🔮 או שלח לי קישור התחברות למייל (בלי סיסמה)
          </button>
        </form>

        <button
          className="btn-link"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setError(null)
            setInfo(null)
          }}
        >
          {mode === 'login' ? 'אין לך חשבון? הרשמה' : 'יש לך חשבון? התחברות'}
        </button>

        <InstallButton />

        <div className="download-links">
          <span>הורדת האפליקציה:</span>
          <a href={DL + 'FILZI-Setup.exe'}>🪟 Windows</a>
          <a href={DL + 'FILZI.dmg'}>🍎 Mac</a>
          <a href={DL + 'FILZI.AppImage'}>🐧 Linux</a>
          <a href={DL + 'FILZI.apk'}>🤖 Android</a>
        </div>
      </div>
    </div>
  )
}
