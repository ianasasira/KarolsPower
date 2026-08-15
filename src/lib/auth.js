// Lightweight env-variable based admin auth.
// The username/password are checked against VITE_ADMIN_USERNAME / VITE_ADMIN_PASSWORD.
// On success we store the shared API secret as a session token in localStorage;
// that token is sent to the admin-write Edge Function which verifies it server-side.

const TOKEN_KEY = 'karols_admin_token'

export function login(username, password) {
  const expectedUser = import.meta.env.VITE_ADMIN_USERNAME
  const expectedPass = import.meta.env.VITE_ADMIN_PASSWORD
  const token = import.meta.env.VITE_ADMIN_API_SECRET

  if (!expectedUser || !expectedPass || !token) {
    throw new Error('Admin env variables are not configured. Check your .env file.')
  }

  if (username === expectedUser && password === expectedPass) {
    localStorage.setItem(TOKEN_KEY, token)
    return true
  }
  return false
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
}

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function isLoggedIn() {
  return Boolean(getAdminToken())
}

export function adminUsername() {
  return import.meta.env.VITE_ADMIN_USERNAME || 'admin'
}
