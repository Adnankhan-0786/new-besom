import { Suspense, lazy, useState } from 'react'
import LoginPage from './pages/Login/LoginPage.jsx'
import { getSession, logout } from './api/auth.js'
import { loadAppRoutes } from './routes/loadAppRoutes.js'

// Signed out: the login page (prerendered into index.html).
// Signed in: the dashboard, loaded as a separate file so sign in stays fast.
const AppRoutes = lazy(loadAppRoutes)

export default function App() {
  const [user, setUser] = useState(getSession)

  const signOut = () => {
    logout()
    history.replaceState(null, '', location.pathname)
    document.title = 'Sign in | Meter Data Management'
    setUser(null)
  }

  if (!user) return <LoginPage onLogin={setUser} />
  return (
    <Suspense fallback={<div className="boot" />}>
      <AppRoutes user={user} onLogout={signOut} />
    </Suspense>
  )
}
