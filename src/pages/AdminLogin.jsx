import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { isLoggedIn, login } from '../lib/auth'
import { Button, Card, ErrorMessage, Field, Input } from '../components/ui'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (isLoggedIn()) {
    return <Navigate to="/admin" replace />
  }

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      if (login(username.trim(), password)) {
        navigate('/admin', { replace: true })
      } else {
        setError('Incorrect username or password.')
      }
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Admin Login</h1>
          <p className="mt-1 text-sm text-gray-500">
            Karols Hostel Mbarara — Electricity Payments
          </p>
        </div>
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Username">
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                required
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            <ErrorMessage>{error}</ErrorMessage>
            <Button type="submit" className="w-full">
              Log in
            </Button>
          </form>
        </Card>
        <p className="mt-4 text-center">
          <Link to="/" className="text-sm text-green-700 hover:underline">
            ← Back to public dashboard
          </Link>
        </p>
      </div>
    </div>
  )
}
