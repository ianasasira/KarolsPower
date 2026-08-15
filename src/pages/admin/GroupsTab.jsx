import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { adminWrite } from '../../lib/api'
import { formatAmount, formatDate } from '../../lib/format'
import {
  Button,
  Card,
  ErrorMessage,
  Field,
  Input,
  Spinner,
  SuccessMessage,
} from '../../components/ui'
import GroupStatusPill from '../../components/GroupStatusPill'

const EMPTY_FORM = { name: '', turn_order: '', amount_expected_per_member: '' }

export default function GroupsTab() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(EMPTY_FORM)

  const load = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('groups')
      .select('*')
      .order('turn_order')
    if (fetchError) setError(fetchError.message)
    else setGroups(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function flash(message) {
    setNotice(message)
    setTimeout(() => setNotice(''), 4000)
  }

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      await load()
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  function handleCreate(e) {
    e.preventDefault()
    run(async () => {
      await adminWrite({
        action: 'insert',
        table: 'groups',
        data: {
          name: form.name.trim(),
          turn_order:
            Number(form.turn_order) ||
            Math.max(0, ...groups.map((g) => g.turn_order)) + 1,
          amount_expected_per_member: Number(form.amount_expected_per_member) || 0,
          status: 'waiting',
        },
      })
      setForm(EMPTY_FORM)
      setShowForm(false)
      flash('Group created.')
    })
  }

  function startEdit(g) {
    setEditingId(g.id)
    setEditForm({
      name: g.name,
      turn_order: String(g.turn_order),
      amount_expected_per_member: String(g.amount_expected_per_member),
    })
  }

  function handleUpdate(e) {
    e.preventDefault()
    run(async () => {
      await adminWrite({
        action: 'update',
        table: 'groups',
        id: editingId,
        data: {
          name: editForm.name.trim(),
          turn_order: Number(editForm.turn_order) || 0,
          amount_expected_per_member:
            Number(editForm.amount_expected_per_member) || 0,
        },
      })
      setEditingId(null)
      flash('Group updated.')
    })
  }

  function handleDelete(g) {
    if (
      !window.confirm(
        `Delete "${g.name}"? This also deletes its members and their payment records.`
      )
    ) {
      return
    }
    run(async () => {
      await adminWrite({ action: 'delete', table: 'groups', id: g.id })
      flash('Group deleted.')
    })
  }

  function handleSetActive(g) {
    const active = groups.find((x) => x.status === 'active')
    const message = active
      ? `Set "${g.name}" as the active group? "${active.name}" will be closed today, and "${g.name}" will run from today for 21 days.`
      : `Set "${g.name}" as the active group? It will run from today for 21 days.`
    if (!window.confirm(message)) return
    run(async () => {
      await adminWrite({ action: 'set_active_group', data: { group_id: g.id } })
      flash(`"${g.name}" is now the active group.`)
    })
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Groups</h2>
        <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? 'secondary' : 'primary'}>
          {showForm ? 'Cancel' : '+ New group'}
        </Button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{notice}</SuccessMessage>

      {showForm && (
        <Card>
          <form onSubmit={handleCreate} className="space-y-3">
            <Field label="Group name">
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Group D"
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Rotation order">
                <Input
                  type="number"
                  min="1"
                  value={form.turn_order}
                  onChange={(e) => setForm({ ...form, turn_order: e.target.value })}
                  placeholder="auto"
                />
              </Field>
              <Field label="Amount per member (UGX)">
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={form.amount_expected_per_member}
                  onChange={(e) =>
                    setForm({ ...form, amount_expected_per_member: e.target.value })
                  }
                  required
                />
              </Field>
            </div>
            <Button type="submit" disabled={busy} className="w-full sm:w-auto">
              {busy ? 'Saving…' : 'Create group'}
            </Button>
          </form>
        </Card>
      )}

      {groups.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">No groups yet. Create one to get started.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <li key={g.id}>
              <Card>
                {editingId === g.id ? (
                  <form onSubmit={handleUpdate} className="space-y-3">
                    <Field label="Group name">
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        required
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Rotation order">
                        <Input
                          type="number"
                          min="1"
                          value={editForm.turn_order}
                          onChange={(e) =>
                            setEditForm({ ...editForm, turn_order: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Amount per member (UGX)">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          value={editForm.amount_expected_per_member}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              amount_expected_per_member: e.target.value,
                            })
                          }
                        />
                      </Field>
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" disabled={busy}>
                        {busy ? 'Saving…' : 'Save'}
                      </Button>
                      <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-900">
                        #{g.turn_order} — {g.name}
                      </h3>
                      <GroupStatusPill status={g.status} />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-gray-500">Per member</p>
                        <p className="font-semibold">{formatAmount(g.amount_expected_per_member)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Start</p>
                        <p className="font-semibold">{formatDate(g.start_date)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Due</p>
                        <p className="font-semibold">{formatDate(g.due_date)}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {g.status !== 'active' && (
                        <Button onClick={() => handleSetActive(g)} disabled={busy}>
                          Set as active group
                        </Button>
                      )}
                      <Button variant="secondary" onClick={() => startEdit(g)} disabled={busy}>
                        Edit
                      </Button>
                      <Button variant="danger" onClick={() => handleDelete(g)} disabled={busy}>
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
