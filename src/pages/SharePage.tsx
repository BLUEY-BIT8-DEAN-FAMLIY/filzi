import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, TRANSFERS_BUCKET } from '../lib/supabase'
import { formatBytes, formatDate, fileIcon } from '../lib/format'

interface SharedFile {
  name: string
  size: number
  path: string
}

interface SharedTransfer {
  title: string | null
  created_at: string
  expires_at: string
  files: SharedFile[]
}

export default function SharePage() {
  const { token } = useParams<{ token: string }>()
  const [transfer, setTransfer] = useState<SharedTransfer | null>(null)
  const [status, setStatus] = useState<'loading' | 'ok' | 'not-found'>('loading')

  useEffect(() => {
    if (!token) return
    supabase
      .rpc('get_transfer_by_token', { p_token: token })
      .then(({ data, error }) => {
        if (error || !data) {
          setStatus('not-found')
        } else {
          setTransfer(data as SharedTransfer)
          setStatus('ok')
        }
      })
  }, [token])

  const publicUrl = (path: string) =>
    supabase.storage.from(TRANSFERS_BUCKET).getPublicUrl(path, { download: true }).data.publicUrl

  const markDownload = () => {
    if (token) supabase.rpc('increment_download', { p_token: token }).then(() => {})
  }

  const downloadAll = () => {
    if (!transfer) return
    markDownload()
    transfer.files.forEach((file, i) => {
      setTimeout(() => {
        const a = document.createElement('a')
        a.href = publicUrl(file.path)
        a.download = file.name
        a.click()
      }, i * 400)
    })
  }

  return (
    <div className="share-page">
      <div className="share-card">
        <div className="login-logo">
          <img src={import.meta.env.BASE_URL + 'filzi.svg'} alt="FILZI" width={56} height={56} />
          <h1>FILZI</h1>
        </div>

        {status === 'loading' && <p className="muted">טוען…</p>}

        {status === 'not-found' && (
          <div className="empty-state">
            <div className="empty-icon">😕</div>
            <p>הקישור לא נמצא או שפג תוקפו</p>
            <Link to="/" className="btn-link">
              לדף הבית של FILZI
            </Link>
          </div>
        )}

        {status === 'ok' && transfer && (
          <>
            <h2 className="share-title">{transfer.title || 'קבצים שותפו איתך'}</h2>
            <p className="muted">
              נשלח ב־{formatDate(transfer.created_at)} · בתוקף עד {formatDate(transfer.expires_at)}
            </p>

            <ul className="picked-files">
              {transfer.files.map((file) => (
                <li key={file.path}>
                  <span>
                    {fileIcon(file.name)} {file.name}
                  </span>
                  <span className="muted">{formatBytes(file.size)}</span>
                  <a
                    className="btn-ghost"
                    href={publicUrl(file.path)}
                    onClick={markDownload}
                    download={file.name}
                  >
                    ⬇️
                  </a>
                </li>
              ))}
            </ul>

            <button className="btn-primary btn-send" onClick={downloadAll}>
              ⬇️ הורדת כל הקבצים (
              {formatBytes(transfer.files.reduce((s, f) => s + f.size, 0))})
            </button>

            <p className="muted share-footer">
              רוצה גם לשלוח קבצים גדולים בחינם? <Link to="/">הצטרפו ל־FILZI</Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
