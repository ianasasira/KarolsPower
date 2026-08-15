import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { formatAmount, formatDate, formatDateTime } from '../../lib/format'
import { downloadCsv } from '../../lib/csv'
import { Button, Card, ErrorMessage, Select, Spinner } from '../../components/ui'
import PhotoThumb from '../../components/PhotoThumb'

export default function PaymentsLogTab() {
  const [groups, setGroups] = useState([])
  const [members, setMembers] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [groupFilter, setGroupFilter] = useState('')

  const load = useCallback(async () => {
    const [groupsRes, membersRes, paymentsRes] = await Promise.all([
      supabase.from('groups').select('*').order('turn_order'),
      supabase.from('members').select('*').order('name'),
      supabase.from('payments').select('*').order('recorded_at', { ascending: false }),
    ])
    if (groupsRes.error) setError(groupsRes.error.message)
    else if (membersRes.error) setError(membersRes.error.message)
    else if (paymentsRes.error) setError(paymentsRes.error.message)
    else {
      setGroups(groupsRes.data ?? [])
      setMembers(membersRes.data ?? [])
      setPayments(paymentsRes.data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const memberName = useMemo(() => new Map(members.map((m) => [m.id, m.name])), [members])
  const groupName = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups])

  const filtered = groupFilter
    ? payments.filter((p) => p.group_id === groupFilter)
    : payments

  function exportCsv() {
    const rows = [
      ['Member', 'Group', 'Amount (UGX)', 'Date Paid', 'Recorded By', 'Recorded At', 'Proof Photo URL'],
      ...filtered.map((p) => [
        memberName.get(p.member_id) ?? 'Unknown',
        groupName.get(p.group_id) ?? 'Unknown',
        p.amount,
        formatDate(p.date_paid),
        p.recorded_by,
        formatDateTime(p.recorded_at),
        p.proof_photo_url ?? '',
      ]),
    ]
    downloadCsv('karols-hostel-payments-log.csv', rows)
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-gray-900">
          Payments Log <span className="text-sm font-normal text-gray-500">({filtered.length})</span>
        </h2>
        <div className="flex gap-2">
          <Select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="w-auto"
          >
            <option value="">All groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={exportCsv} disabled={filtered.length === 0}>
            Download CSV
          </Button>
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {filtered.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">No payments recorded yet.</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {filtered.map((p) => (
            <li key={p.id}>
              <Card className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">
                      {memberName.get(p.member_id) ?? 'Unknown member'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {groupName.get(p.group_id) ?? 'Unknown group'} · Paid{' '}
                      {formatDate(p.date_paid)} · by {p.recorded_by} ·{' '}
                      {formatDateTime(p.recorded_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold text-green-700">
                      {formatAmount(p.amount)}
                    </span>
                    <PhotoThumb url={p.proof_photo_url} alt="Proof of payment" />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
