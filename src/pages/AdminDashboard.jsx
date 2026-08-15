import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { isLoggedIn, logout } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { Card } from '../components/ui'
import GroupsTab from './admin/GroupsTab'
import MembersTab from './admin/MembersTab'
import RecordPaymentTab from './admin/RecordPaymentTab'
import PaymentsLogTab from './admin/PaymentsLogTab'
import ComplaintsTab from './admin/ComplaintsTab'

const TABS = [
  { id: 'groups', label: 'Groups' },
  { id: 'members', label: 'Members' },
  { id: 'record', label: 'Record Payment' },
  { id: 'payments', label: 'Payments Log' },
  { id: 'complaints', label: 'Complaints' },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('groups')

  if (!isLoggedIn()) {
    return <Navigate to="/admin/login" replace />
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <Card className="max-w-md border-yellow-300 bg-yellow-50">
          <p className="text-sm text-yellow-800">
            Supabase is not configured. Fill in <code>.env</code> and restart the
            dev server.
          </p>
        </Card>
      </div>
    )
  }

  function handleLogout() {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-800 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-4">
          <div>
            <h1 className="text-lg leading-tight font-bold">Admin Dashboard</h1>
            <p className="text-sm text-green-200">
              Karols Hostel Mbarara — Electricity Payments
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-green-100 hover:bg-green-700"
            >
              View site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-green-100 hover:bg-green-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-11 shrink-0 border-b-2 px-3 py-2 text-sm font-semibold whitespace-nowrap ${
                tab === t.id
                  ? 'border-green-700 text-green-800'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-16">
        {tab === 'groups' && <GroupsTab />}
        {tab === 'members' && <MembersTab />}
        {tab === 'record' && <RecordPaymentTab />}
        {tab === 'payments' && <PaymentsLogTab />}
        {tab === 'complaints' && <ComplaintsTab />}
      </main>
    </div>
  )
}
