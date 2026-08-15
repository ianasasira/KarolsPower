import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { formatAmount, formatDate, formatDateTime, daysRemaining } from '../lib/format'
import { downloadCsv } from '../lib/csv'
import { Button, Card, Spinner } from '../components/ui'
import StatusBadge from '../components/StatusBadge'
import PhotoThumb from '../components/PhotoThumb'
import ComplaintsSection from '../components/ComplaintsSection'

export default function PublicDashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [groups, setGroups] = useState([])
  const [members, setMembers] = useState([])
  const [payments, setPayments] = useState([])
  const [showPast, setShowPast] = useState(false)

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setError('')
    try {
      const [groupsRes, membersRes, paymentsRes] = await Promise.all([
        supabase.from('groups').select('*').order('turn_order'),
        supabase.from('members').select('*').eq('active', true).order('name'),
        supabase
          .from('payments')
          .select('*')
          .order('recorded_at', { ascending: false }),
      ])
      if (groupsRes.error) throw groupsRes.error
      if (membersRes.error) throw membersRes.error
      if (paymentsRes.error) throw paymentsRes.error
      setGroups(groupsRes.data ?? [])
      setMembers(membersRes.data ?? [])
      setPayments(paymentsRes.data ?? [])
    } catch (err) {
      setError(err.message || 'Failed to load data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const activeGroup = groups.find((g) => g.status === 'active') ?? null
  const pastGroups = useMemo(
    () =>
      groups
        .filter((g) => g.status === 'done')
        .sort((a, b) => (b.due_date || '').localeCompare(a.due_date || '')),
    [groups]
  )

  const activeMembers = useMemo(
    () => (activeGroup ? members.filter((m) => m.group_id === activeGroup.id) : []),
    [members, activeGroup]
  )

  const paymentsByMember = useMemo(() => {
    const map = new Map()
    if (!activeGroup) return map
    for (const p of payments) {
      if (p.group_id !== activeGroup.id) continue
      if (!map.has(p.member_id)) map.set(p.member_id, [])
      map.get(p.member_id).push(p)
    }
    return map
  }, [payments, activeGroup])

  const paidCount = activeMembers.filter((m) => paymentsByMember.has(m.id)).length
  const remaining = activeGroup ? daysRemaining(activeGroup.due_date) : null

  function exportCsv() {
    const memberName = new Map(members.map((m) => [m.id, m.name]))
    const groupName = new Map(groups.map((g) => [g.id, g.name]))
    const rows = [
      ['Member', 'Group', 'Amount (UGX)', 'Date Paid', 'Time Recorded'],
      ...payments.map((p) => [
        memberName.get(p.member_id) ?? 'Unknown',
        groupName.get(p.group_id) ?? 'Unknown',
        p.amount,
        formatDate(p.date_paid),
        formatDateTime(p.recorded_at),
      ]),
    ]
    downloadCsv('karols-hostel-payments.csv', rows)
  }

  if (!isSupabaseConfigured) {
    return (
      <PageShell>
        <Card className="border-yellow-300 bg-yellow-50">
          <h2 className="text-lg font-bold text-yellow-900">Setup required</h2>
          <p className="mt-2 text-sm text-yellow-800">
            Supabase is not configured yet. Copy <code>.env.example</code> to{' '}
            <code>.env</code> and fill in your Supabase URL and anon key, then
            restart the dev server. See the README for full setup steps.
          </p>
        </Card>
      </PageShell>
    )
  }

  return (
    <PageShell>
      {loading ? (
        <Spinner />
      ) : error ? (
        <Card className="border-red-300 bg-red-50">
          <p className="text-sm text-red-700">{error}</p>
          <Button variant="secondary" className="mt-3" onClick={load}>
            Retry
          </Button>
        </Card>
      ) : (
        <>
          {/* Active group card */}
          {activeGroup ? (
            <Card className="border-green-200">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-green-700 uppercase">
                    Now paying
                  </p>
                  <h2 className="mt-0.5 text-2xl font-bold text-gray-900">
                    {activeGroup.name}
                  </h2>
                </div>
                {remaining !== null && (
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      remaining < 0
                        ? 'bg-red-100 text-red-800'
                        : remaining <= 3
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {remaining < 0
                      ? `${Math.abs(remaining)} day${Math.abs(remaining) === 1 ? '' : 's'} overdue`
                      : remaining === 0
                        ? 'Due today'
                        : `${remaining} day${remaining === 1 ? '' : 's'} left`}
                  </span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Stat label="Due date" value={formatDate(activeGroup.due_date)} />
                <Stat
                  label="Per member"
                  value={formatAmount(activeGroup.amount_expected_per_member)}
                />
                <Stat label="Paid" value={`${paidCount} / ${activeMembers.length}`} />
                <Stat label="Started" value={formatDate(activeGroup.start_date)} />
              </div>
            </Card>
          ) : (
            <Card className="border-yellow-300 bg-yellow-50">
              <p className="text-sm text-yellow-800">
                No group is currently active. The next group&apos;s turn will appear
                here once the admin activates it.
              </p>
            </Card>
          )}

          {/* Member payment status list */}
          {activeGroup && (
            <section className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-gray-900">
                  {activeGroup.name} members
                </h2>
                <Button variant="secondary" onClick={exportCsv}>
                  Download CSV
                </Button>
              </div>

              {activeMembers.length === 0 ? (
                <Card>
                  <p className="text-sm text-gray-500">
                    No members in this group yet.
                  </p>
                </Card>
              ) : (
                <ul className="space-y-2">
                  {activeMembers.map((m) => {
                    const memberPayments = paymentsByMember.get(m.id) ?? []
                    const paid = memberPayments.length > 0
                    const latest = paid ? memberPayments[0] : null
                    return (
                      <li key={m.id}>
                        <Card className="py-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">
                                {m.name}
                              </p>
                              <p className="text-sm text-gray-500">
                                {formatAmount(activeGroup.amount_expected_per_member)}
                                {paid && latest && (
                                  <>
                                    {' · '}
                                    <span className="text-green-700">
                                      Paid {formatDateTime(latest.date_paid)}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              {latest?.proof_photo_url && (
                                <PhotoThumb
                                  url={latest.proof_photo_url}
                                  alt={`Proof of payment by ${m.name}`}
                                />
                              )}
                              <StatusBadge paid={paid} />
                            </div>
                          </div>
                        </Card>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )}

          {/* Past groups */}
          {pastGroups.length > 0 && (
            <section className="mt-8">
              <button
                type="button"
                onClick={() => setShowPast((v) => !v)}
                className="flex min-h-11 w-full items-center justify-between rounded-lg bg-gray-100 px-4 py-2 text-left font-semibold text-gray-800"
                aria-expanded={showPast}
              >
                Past groups ({pastGroups.length})
                <span className="text-xl" aria-hidden>
                  {showPast ? '−' : '+'}
                </span>
              </button>
              {showPast && (
                <div className="mt-3 space-y-3">
                  {pastGroups.map((g) => {
                    const groupPayments = payments.filter((p) => p.group_id === g.id)
                    const paidMembers = new Set(groupPayments.map((p) => p.member_id))
                    const total = groupPayments.reduce(
                      (sum, p) => sum + Number(p.amount || 0),
                      0
                    )
                    return (
                      <Card key={g.id}>
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-gray-900">{g.name}</h3>
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                            done
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                          <Stat
                            label="Period"
                            value={`${formatDate(g.start_date)} – ${formatDate(g.due_date)}`}
                          />
                          <Stat
                            label="Members paid"
                            value={`${paidMembers.size} / ${members.filter((m) => m.group_id === g.id).length}`}
                          />
                          <Stat label="Collected" value={formatAmount(total)} />
                          <Stat
                            label="Per member"
                            value={formatAmount(g.amount_expected_per_member)}
                          />
                        </div>
                      </Card>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          <ComplaintsSection />
        </>
      )}
    </PageShell>
  )
}

function Stat({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-semibold text-gray-900">{value}</p>
    </div>
  )
}

function PageShell({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-800 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-4">
          <div>
            <h1 className="text-lg leading-tight font-bold sm:text-xl">
              Karols Hostel Mbarara
            </h1>
            <p className="text-sm text-green-200">Electricity Payments</p>
          </div>
          <Link
            to="/admin/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-green-100 hover:bg-green-700"
          >
            Admin
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6 pb-16">{children}</main>
    </div>
  )
}
