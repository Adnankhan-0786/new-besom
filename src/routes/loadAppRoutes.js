// The signed-in part of the app, loaded on demand. Called early on sign in so it is ready in time.
export const loadAppRoutes = () => import('./AppRoutes.jsx')
