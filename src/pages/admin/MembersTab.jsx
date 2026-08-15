import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { adminWrite } from '../../lib/api'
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

const EMPTY_FORM = { name: '', phone: '', group_id: '' }

export default function MembersTab() {
  const [groups, setGroups] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(EMPTY_FORM)

  const load = useCallback(async () => {
    const [groupsRes, membersRes] = await Promise.all([
      supabase.from('groups').select('*').order('turn_order'),
      supabase.from('members').select('*').order('name'),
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

  const groupName = (id) => groups.find((g) => g.id === id)?.name ?? '—'

  function handleCreate(e) {
    e.preventDefault()
    run(async () => {
      await adminWrite({
        action: 'insert',
        table: 'members',
        data: {
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          group_id: form.group_id,
        },
      })
      setForm(EMPTY_FORM)
      setShowForm(false)
      flash('Member added.')
    })
  }

  function startEdit(m) {
    setEditingId(m.id)
    setEditForm({ name: m.name, phone: m.phone ?? '', group_id: m.group_id })
  }

  function handleUpdate(e) {
    e.preventDefault()
    run(async () => {
      await adminWrite({
        action: 'update',
        table: 'members',
        id: editingId,
        data: {
          name: editForm.name.trim(),
          phone: editForm.phone.trim() || null,
          group_id: editForm.group_id,
        },
      })
      setEditingId(null)
      flash('Member updated.')
    })
  }

  function handleDelete(m) {
    if (!window.confirm(`Remove "${m.name}"? Their payment records will also be deleted.`)) return
    run(async () => {
      await adminWrite({ action: 'delete', table: 'members', id: m.id })
      flash('Member removed.')
    })
  }

  if (loading) return <Spinner />

  if (groups.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Create a group first (Groups tab), then add members to it.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Members</h2>
        <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? 'secondary' : 'primary'}>
          {showForm ? 'Cancel' : '+ Add member'}
        </Button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{notice}</SuccessMessage>

      {showForm && (
        <Card>
          <form onSubmit={handleCreate} className="space-y-3">
            <Field label="Full name">
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Phone (optional)">
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. 0772 123 456"
                />
              </Field>
              <Field label="Group">
                <Select
                  value={form.group_id}
                  onChange={(e) => setForm({ ...form, group_id: e.target.value })}
                  required
                >
                  <option value="">Choose a group…</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button type="submit" disabled={busy} className="w-full sm:w-auto">
              {busy ? 'Saving…' : 'Add member'}
            </Button>
          </form>
        </Card>
      )}

      {members.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">No members yet.</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.id}>
              <Card className="py-3">
                {editingId === m.id ? (
                  <form onSubmit={handleUpdate} className="space-y-3">
                    <Field label="Full name">
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        required
                      />
                    </Field>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Phone (optional)">
                        <Input
                          type="tel"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        />
                      </Field>
                      <Field label="Group">
                        <Select
                          value={editForm.group_id}
                          onChange={(e) => setEditForm({ ...editForm, group_id: e.target.value })}
                          required
                        >
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </Select>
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
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">{m.name}</p>
                      <p className="text-sm text-gray-500">
                        {groupName(m.group_id)}
                        {m.phone ? ` · ${m.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="secondary" onClick={() => startEdit(m)} disabled={busy}>
                        Edit
                      </Button>
                      <Button variant="danger" onClick={() => handleDelete(m)} disabled={busy}>
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
