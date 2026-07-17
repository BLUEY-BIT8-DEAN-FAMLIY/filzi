import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import InstallButton from './InstallButton'

export default function Layout() {
  const { user, signOut } = useAuth()
  const name =
    (user?.user_metadata?.full_name as string | undefined) || user?.email || ''
  const avatar = user?.user_metadata?.avatar_url as string | undefined

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <img src={import.meta.env.BASE_URL + 'filzi.svg'} alt="" width={32} height={32} />
          <span>FILZI</span>
        </div>
        <nav className="topbar-nav">
          <NavLink to="/" end>
            📁 הדרייב שלי
          </NavLink>
          <NavLink to="/transfer">🚀 העברת קבצים</NavLink>
        </nav>
        <div className="topbar-user">
          <InstallButton compact />
          {avatar && <img src={avatar} alt="" className="avatar" referrerPolicy="no-referrer" />}
          <span className="user-name">{name}</span>
          <button className="btn-ghost" onClick={signOut}>
            יציאה
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
