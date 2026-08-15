import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { adminWrite } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { Button, Card, ErrorMessage, Spinner } from '../../components/ui'
import PhotoThumb from '../../components/PhotoThumb'

export default function ComplaintsTab() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false })
    if (fetchError) setError(fetchError.message)
    else setComplaints(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(c) {
    if (!window.confirm('Delete this comment permanently?')) return
    setBusyId(c.id)
    setError('')
    try {
      await adminWrite({ action: 'delete', table: 'complaints', id: c.id })
      setComplaints((prev) => prev.filter((x) => x.id !== c.id))
    } catch (err) {
      setError(err.message || 'Failed to delete.')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">
        Complaints <span className="text-sm font-normal text-gray-500">({complaints.length})</span>
      </h2>

      <ErrorMessage>{error}</ErrorMessage>

      {complaints.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">No complaints or comments yet.</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {complaints.map((c) => (
            <li key={c.id}>
              <Card className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{c.name || 'Anonymous'}</p>
                    <p className="mt-1 text-sm break-words whitespace-pre-wrap text-gray-700">
                      {c.message}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">{formatDateTime(c.created_at)}</p>
                    {c.photo_url && (
                      <div className="mt-2">
                        <PhotoThumb url={c.photo_url} alt="Complaint photo" />
                      </div>
                    )}
                  </div>
                  <Button
                    variant="danger"
                    onClick={() => handleDelete(c)}
                    disabled={busyId === c.id}
                    className="shrink-0"
                  >
                    {busyId === c.id ? 'Deleting…' : 'Delete'}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
