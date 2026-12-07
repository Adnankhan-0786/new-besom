import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import { getSession } from './api/auth.js'
import './styles/global.css'

// index.html carries the prerendered login page. Reuse it when signed out;
// when a session already exists, draw the dashboard from scratch instead.
const root = document.getElementById('root')
if (root.firstElementChild && !getSession()) hydrateRoot(root, <App />)
else {
  root.textContent = ''
  createRoot(root).render(<App />)
}
