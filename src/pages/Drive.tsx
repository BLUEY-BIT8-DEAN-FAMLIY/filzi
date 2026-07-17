import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { supabase, DRIVE_BUCKET } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { formatBytes, formatDate, fileIcon } from '../lib/format'

interface Entry {
  name: string
  isFolder: boolean
  size: number
  updatedAt: string | null
}

const KEEP_FILE = '.keep'

export default function Drive() {
  const { user } = useAuth()
  const [path, setPath] = useState<string[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const prefix = [user!.id, ...path].join('/')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase.storage
      .from(DRIVE_BUCKET)
      .list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } })
    if (err) {
      setError(`שגיאה בטעינת קבצים: ${err.message}`)
      setEntries([])
    } else {
      const list: Entry[] = (data || [])
        .filter((item) => item.name !== KEEP_FILE)
        .map((item) => ({
          name: item.name,
          isFolder: item.id === null,
          size: (item.metadata?.size as number) || 0,
          updatedAt: item.updated_at || null,
        }))
      list.sort((a, b) =>
        a.isFolder === b.isFolder ? a.name.localeCompare(b.name, 'he') : a.isFolder ? -1 : 1,
      )
      setEntries(list)
    }
    setLoading(false)
  }, [prefix])

  useEffect(() => {
    refresh()
  }, [refresh])

  const uploadFiles = async (files: FileList | File[]) => {
    setError(null)
    for (const file of Array.from(files)) {
      setUploading(file.name)
      const { error: err } = await supabase.storage
        .from(DRIVE_BUCKET)
        .upload(`${prefix}/${file.name}`, file, { upsert: true })
      if (err) setError(`העלאת "${file.name}" נכשלה: ${err.message}`)
    }
    setUploading(null)
    refresh()
  }

  const createFolder = async () => {
    const name = prompt('שם התיקייה החדשה:')?.trim()
    if (!name) return
    if (name.includes('/')) {
      setError('שם תיקייה לא יכול להכיל /')
      return
    }
    const { error: err } = await supabase.storage
      .from(DRIVE_BUCKET)
      .upload(`${prefix}/${name}/${KEEP_FILE}`, new Blob(['']))
    if (err) setError(`יצירת התיקייה נכשלה: ${err.message}`)
    refresh()
  }

  const downloadFile = async (name: string) => {
    const { data, error: err } = await supabase.storage
      .from(DRIVE_BUCKET)
      .createSignedUrl(`${prefix}/${name}`, 60, { download: name })
    if (err || !data) {
      setError(`הורדה נכשלה: ${err?.message || 'שגיאה'}`)
      return
    }
    window.open(data.signedUrl, '_blank')
  }

  const listRecursive = async (folderPrefix: string): Promise<string[]> => {
    const { data } = await supabase.storage
      .from(DRIVE_BUCKET)
      .list(folderPrefix, { limit: 1000 })
    const paths: string[] = []
    for (const item of data || []) {
      if (item.id === null) {
        paths.push(...(await listRecursive(`${folderPrefix}/${item.name}`)))
      } else {
        paths.push(`${folderPrefix}/${item.name}`)
      }
    }
    return paths
  }

  const deleteEntry = async (entry: Entry) => {
    const label = entry.isFolder ? `התיקייה "${entry.name}" וכל תוכנה` : `"${entry.name}"`
    if (!confirm(`למחוק את ${label}?`)) return
    setError(null)
    const paths = entry.isFolder
      ? await listRecursive(`${prefix}/${entry.name}`)
      : [`${prefix}/${entry.name}`]
    if (paths.length > 0) {
      const { error: err } = await supabase.storage.from(DRIVE_BUCKET).remove(paths)
      if (err) setError(`מחיקה נכשלה: ${err.message}`)
    }
    refresh()
  }

  const renameFile = async (entry: Entry) => {
    if (entry.isFolder) {
      setError('שינוי שם לתיקיות עדיין לא נתמך')
      return
    }
    const newName = prompt('שם חדש:', entry.name)?.trim()
    if (!newName || newName === entry.name) return
    const { error: err } = await supabase.storage
      .from(DRIVE_BUCKET)
      .move(`${prefix}/${entry.name}`, `${prefix}/${newName}`)
    if (err) setError(`שינוי השם נכשל: ${err.message}`)
    refresh()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files)
  }

  return (
    <div
      className={`drive ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <div className="page-head">
        <h2>📁 הדרייב שלי</h2>
        <div className="actions">
          <button className="btn-secondary" onClick={createFolder}>
            ➕ תיקייה חדשה
          </button>
          <button className="btn-primary" onClick={() => fileInput.current?.click()}>
            ⬆️ העלאת קבצים
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />
        </div>
      </div>

      <div className="breadcrumb">
        <button onClick={() => setPath([])}>🏠 הבית</button>
        {path.map((segment, i) => (
          <span key={i}>
            <span className="crumb-sep">‹</span>
            <button onClick={() => setPath(path.slice(0, i + 1))}>{segment}</button>
          </span>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {uploading && <div className="alert alert-info">מעלה את {uploading}…</div>}

      {loading ? (
        <div className="empty-state">טוען…</div>
      ) : entries.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🗂️</div>
          <p>התיקייה ריקה — גרור לכאן קבצים או לחץ על "העלאת קבצים"</p>
        </div>
      ) : (
        <table className="file-table">
          <thead>
            <tr>
              <th>שם</th>
              <th>גודל</th>
              <th>עודכן</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.name}>
                <td>
                  {entry.isFolder ? (
                    <button className="file-name" onClick={() => setPath([...path, entry.name])}>
                      📂 {entry.name}
                    </button>
                  ) : (
                    <span className="file-name">
                      {fileIcon(entry.name)} {entry.name}
                    </span>
                  )}
                </td>
                <td>{entry.isFolder ? '—' : formatBytes(entry.size)}</td>
                <td>{entry.updatedAt ? formatDate(entry.updatedAt) : '—'}</td>
                <td className="row-actions">
                  {!entry.isFolder && (
                    <>
                      <button title="הורדה" onClick={() => downloadFile(entry.name)}>
                        ⬇️
                      </button>
                      <button title="שינוי שם" onClick={() => renameFile(entry)}>
                        ✏️
                      </button>
                    </>
                  )}
                  <button title="מחיקה" onClick={() => deleteEntry(entry)}>
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
