import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { isSupabaseConfigured } from './lib/supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Drive from './pages/Drive'
import Transfer from './pages/Transfer'
import SharePage from './pages/SharePage'
import SetupNotice from './components/SetupNotice'

function Protected() {
  const { user, loading } = useAuth()
  if (loading) return <div className="full-center muted">טוען…</div>
  if (!user) return <Login />
  return <Layout />
}

const basename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export default function App() {
  if (!isSupabaseConfigured) return <SetupNotice />
  return (
    <AuthProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/s/:token" element={<SharePage />} />
          <Route element={<Protected />}>
            <Route path="/" element={<Drive />} />
            <Route path="/transfer" element={<Transfer />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
