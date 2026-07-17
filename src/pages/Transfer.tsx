import { useEffect, useRef, useState, type DragEvent } from 'react'
import { supabase, TRANSFERS_BUCKET } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { formatBytes, formatDate, daysLeft, fileIcon } from '../lib/format'

interface TransferRow {
  id: string
  title: string | null
  token: string
  expires_at: string
  download_count: number
  created_at: string
  transfer_files: { id: string; name: string; size: number }[]
}

export default function Transfer() {
  const { user } = useAuth()
  const [files, setFiles] = useState<File[]>([])
  const [title, setTitle] = useState('')
  const [expiryDays, setExpiryDays] = useState(7)
  const [sending, setSending] = useState(false)
  const [progress, setProgress] = useState('')
  const [shareLink, setShareLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<TransferRow[]>([])
  const [dragOver, setDragOver] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const loadHistory = async () => {
    const { data } = await supabase
      .from('transfers')
      .select('id, title, token, expires_at, download_count, created_at, transfer_files(id, name, size)')
      .order('created_at', { ascending: false })
      .limit(20)
    setHistory((data as TransferRow[]) || [])
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const addFiles = (newFiles: FileList | File[]) => {
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name))
      return [...prev, ...Array.from(newFiles).filter((f) => !names.has(f.name))]
    })
    setShareLink(null)
  }

  const totalSize = files.reduce((sum, f) => sum + f.size, 0)

  const send = async () => {
    if (!files.length) return
    setSending(true)
    setError(null)
    setShareLink(null)
    try {
      const expiresAt = new Date(Date.now() + expiryDays * 86400000).toISOString()
      const { data: transfer, error: insertErr } = await supabase
        .from('transfers')
        .insert({ owner: user!.id, title: title.trim() || null, expires_at: expiresAt })
        .select()
        .single()
      if (insertErr || !transfer) throw new Error(insertErr?.message || 'יצירת ההעברה נכשלה')

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        setProgress(`מעלה ${i + 1}/${files.length}: ${file.name}`)
        const path = `${user!.id}/${transfer.id}/${file.name}`
        const { error: upErr } = await supabase.storage
          .from(TRANSFERS_BUCKET)
          .upload(path, file)
        if (upErr) throw new Error(`העלאת "${file.name}" נכשלה: ${upErr.message}`)
        const { error: fileErr } = await supabase.from('transfer_files').insert({
          transfer_id: transfer.id,
          name: file.name,
          size: file.size,
          path,
        })
        if (fileErr) throw new Error(fileErr.message)
      }

      const link = `${window.location.origin}/s/${transfer.token}`
      setShareLink(link)
      setFiles([])
      setTitle('')
      loadHistory()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'שגיאה לא צפויה')
    } finally {
      setSending(false)
      setProgress('')
    }
  }

  const copyLink = async (link: string) => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const deleteTransfer = async (row: TransferRow) => {
    if (!confirm(`למחוק את ההעברה "${row.title || row.token.slice(0, 8)}"? הקישור יפסיק לעבוד.`)) return
    const paths = row.transfer_files.map((f) => `${user!.id}/${row.id}/${f.name}`)
    if (paths.length) await supabase.storage.from(TRANSFERS_BUCKET).remove(paths)
    await supabase.from('transfers').delete().eq('id', row.id)
    loadHistory()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
  }

  return (
    <div className="transfer">
      <div className="page-head">
        <h2>🚀 העברת קבצים</h2>
      </div>

      <div className="transfer-grid">
        <div
          className={`transfer-box ${dragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <button className="drop-zone" onClick={() => fileInput.current?.click()}>
            <div className="empty-icon">📦</div>
            <strong>לחץ להוספת קבצים</strong>
            <span>או גרור אותם לכאן</span>
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => e.target.files && addFiles(e.target.files)}
          />

          {files.length > 0 && (
            <ul className="picked-files">
              {files.map((file) => (
                <li key={file.name}>
                  <span>
                    {fileIcon(file.name)} {file.name}
                  </span>
                  <span className="muted">{formatBytes(file.size)}</span>
                  <button
                    title="הסרה"
                    onClick={() => setFiles(files.filter((f) => f.name !== file.name))}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <input
            className="transfer-title"
            placeholder="כותרת להעברה (לא חובה)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <label className="expiry-row">
            תוקף הקישור:
            <select value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))}>
              <option value={1}>יום אחד</option>
              <option value={3}>3 ימים</option>
              <option value={7}>שבוע</option>
              <option value={30}>חודש</option>
            </select>
          </label>

          {error && <div className="alert alert-error">{error}</div>}
          {progress && <div className="alert alert-info">{progress}</div>}

          {shareLink ? (
            <div className="share-result">
              <div className="alert alert-success">ההעברה מוכנה! 🎉</div>
              <div className="share-link-row">
                <input readOnly value={shareLink} dir="ltr" onFocus={(e) => e.target.select()} />
                <button className="btn-primary" onClick={() => copyLink(shareLink)}>
                  {copied ? '✓ הועתק' : 'העתקת קישור'}
                </button>
              </div>
            </div>
          ) : (
            <button
              className="btn-primary btn-send"
              disabled={!files.length || sending}
              onClick={send}
            >
              {sending
                ? 'שולח…'
                : files.length
                  ? `יצירת קישור שיתוף (${files.length} קבצים, ${formatBytes(totalSize)})`
                  : 'בחר קבצים כדי להתחיל'}
            </button>
          )}
        </div>

        <div className="transfer-history">
          <h3>ההעברות שלי</h3>
          {history.length === 0 ? (
            <p className="muted">עדיין אין העברות</p>
          ) : (
            <ul>
              {history.map((row) => {
                const left = daysLeft(row.expires_at)
                const link = `${window.location.origin}/s/${row.token}`
                return (
                  <li key={row.id} className="history-item">
                    <div className="history-main">
                      <strong>{row.title || `${row.transfer_files.length} קבצים`}</strong>
                      <span className="muted">
                        {formatDate(row.created_at)} · {row.transfer_files.length} קבצים ·{' '}
                        {formatBytes(row.transfer_files.reduce((s, f) => s + f.size, 0))}
                      </span>
                      <span className={left === 0 ? 'expired' : 'muted'}>
                        {left === 0 ? 'פג תוקף' : `בתוקף עוד ${left} ימים`} · {row.download_count}{' '}
                        הורדות
                      </span>
                    </div>
                    <div className="history-actions">
                      <button title="העתקת קישור" onClick={() => copyLink(link)}>
                        🔗
                      </button>
                      <button title="מחיקה" onClick={() => deleteTransfer(row)}>
                        🗑️
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
