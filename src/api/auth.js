// DEMO ONLY. One fixed account until the real login API is ready.
// To connect the API, replace the body of login() with a fetch:
//
//   const res = await fetch('/api/login', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ username, password }),
//   })
//   if (res.status === 401) throw new Error('Username or password is incorrect.')
//   if (!res.ok) throw new Error('The server did not respond. Try again in a minute.')
//   return saveSession(await res.json())

const DEMO_USER = { username: 'bescomuser1', password: 'user123', name: 'BESCOM User', role: 'Operator' }
const KEY = 'mdm.session'

export async function login({ username, password }) {
  await new Promise((r) => setTimeout(r, 900))
  // Username ignores capitals; spaces around either field are ignored.
  const sameUser = username.trim().toLowerCase() === DEMO_USER.username
  if (!sameUser || password.trim() !== DEMO_USER.password) {
    throw new Error('Username or password is incorrect.')
  }
  return saveSession({ username: DEMO_USER.username, name: DEMO_USER.name, role: DEMO_USER.role })
}

export function logout() {
  try { sessionStorage.removeItem(KEY) } catch {}
}

export function getSession() {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null }
}

function saveSession(user) {
  try { sessionStorage.setItem(KEY, JSON.stringify(user)) } catch {}
  return user
}
