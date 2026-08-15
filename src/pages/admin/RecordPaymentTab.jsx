import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { adminWrite } from '../../lib/api'
import { uploadPhoto } from '../../lib/storage'
import { adminUsername } from '../../lib/auth'
import { formatAmount } from '../../lib/format'
import {
  Button,
  Card,
  ErrorMessage,
  Field,
  Input,
  Select,
  Spinner,
  SuccessMessage,
} from '../../components/ui'

function todayIso() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function RecordPaymentTab() {
  const [groups, setGroups] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [showAllMembers, setShowAllMembers] = useState(false)
  const [memberId, setMemberId] = useState('')
  const [amount, setAmount] = useState('')
  const [datePaid, setDatePaid] = useState(todayIso())
  const [photo, setPhoto] = useState(null)
  const fileInputRef = useRef(null)

  const load = useCallback(async () => {
    const [groupsRes, membersRes] = await Promise.all([
      supabase.from('groups').select('*').order('turn_order'),
      supabase.from('members').select('*').eq('active', true).order('name'),
    ])
    if (groupsRes.error) setError(groupsRes.error.message)
    else if (membersRes.error) setError(membersRes.error.message)
    else {
      setGroups(groupsRes.data ?? [])
      setMembers(membersRes.data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const activeGroup = groups.find((g) => g.status === 'active') ?? null

  const selectableMembers = useMemo(() => {
    if (showAllMembers || !activeGroup) return members
    return members.filter((m) => m.group_id === activeGroup.id)
  }, [members, activeGroup, showAllMembers])

  const selectedMember = members.find((m) => m.id === memberId) ?? null

  // When a member is picked, prefill the amount from their group's expected amount.
  function handleMemberChange(id) {
    setMemberId(id)
    const member = members.find((m) => m.id === id)
    const group = member && groups.find((g) => g.id === member.group_id)
    if (group) setAmount(String(group.amount_expected_per_member ?? ''))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    if (!selectedMember) {
      setError('Please choose a member.')
      return
    }
    if (!amount || Number(amount) <= 0) {
      setError('Please enter a valid amount.')
      return
    }
    if (!datePaid) {
      setError('Please choose the date paid.')
      return
    }
    setBusy(true)
    try {
      let proof_photo_url = null
      if (photo) {
        proof_photo_url = await uploadPhoto('proofs', photo)
      }
      await adminWrite({
        action: 'insert',
        table: 'payments',
        data: {
          member_id: selectedMember.id,
          group_id: selectedMember.group_id,
          amount: Number(amount),
          date_paid: datePaid,
          proof_photo_url,
          recorded_by: adminUsername(),
        },
      })
      setNotice(`Payment recorded for ${selectedMember.name}.`)
      setMemberId('')
      setAmount('')
      setDatePaid(todayIso())
      setPhoto(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      setError(err.message || 'Failed to record payment.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="max-w-lg space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Record Payment</h2>

      {activeGroup ? (
        <Card className="border-green-200 bg-green-50 py-3">
          <p className="text-sm text-green-800">
            Active group: <strong>{activeGroup.name}</strong> —{' '}
            {formatAmount(activeGroup.amount_expected_per_member)} per member
          </p>
        </Card>
      ) : (
        <Card className="border-yellow-300 bg-yellow-50 py-3">
          <p className="text-sm text-yellow-800">
            No group is active. You can still record a payment for any member.
          </p>
        </Card>
      )}

      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{notice}</SuccessMessage>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Member">
            <Select
              value={memberId}
              onChange={(e) => handleMemberChange(e.target.value)}
              required
            >
              <option value="">Choose a member…</option>
              {selectableMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {showAllMembers ? ` (${groups.find((g) => g.id === m.group_id)?.name ?? ''})` : ''}
                </option>
              ))}
            </Select>
          </Field>

          {activeGroup && (
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={showAllMembers}
                onChange={(e) => {
                  setShowAllMembers(e.target.checked)
                  setMemberId('')
                }}
                className="h-4 w-4"
              />
              Show members from all groups
            </label>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Amount (UGX)">
              <Input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </Field>
            <Field label="Date paid">
              <Input
                type="date"
                value={datePaid}
                onChange={(e) => setDatePaid(e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Proof of payment photo (optional)">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-gray-600 file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700"
            />
          </Field>

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Saving…' : 'Save payment'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
