import { lazy } from 'react'

// Each page loads only when it is opened, so the login screen stays small.
export const ROUTES = {
  '/home': { title: 'Home', page: lazy(() => import('@/pages/Home/HomePage.jsx')) },
  '/consumer': { title: 'Consumer', page: lazy(() => import('@/pages/Consumer/ConsumerPage.jsx')) },
  '/demand': { title: 'Daily Demand', page: lazy(() => import('@/pages/Demand/DemandPage.jsx')) },
  '/load': { title: 'Load Utilisation', page: lazy(() => import('@/pages/Load/LoadPage.jsx')) },
}

export const DEFAULT_ROUTE = '/home'
