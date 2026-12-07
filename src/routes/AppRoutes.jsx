import { Suspense, useEffect } from 'react'
import AppLayout from '@/layouts/AppLayout/AppLayout.jsx'
import { useHashRoute, navigate } from '@/hooks/useHashRoute.js'
import { ROUTES, DEFAULT_ROUTE } from './routes.js'

export default function AppRoutes({ user, onLogout }) {
  const path = useHashRoute()
  const route = ROUTES[path]

  useEffect(() => { if (!route) navigate(DEFAULT_ROUTE) }, [route])
  useEffect(() => { document.title = `${(route || ROUTES[DEFAULT_ROUTE]).title} | MDM Suite` }, [route])

  const Page = (route || ROUTES[DEFAULT_ROUTE]).page
  return (
    <AppLayout path={route ? path : DEFAULT_ROUTE} user={user} onLogout={onLogout}>
      <Suspense fallback={<p className="page-loading">Loading…</p>}>
        <Page />
      </Suspense>
    </AppLayout>
  )
}
