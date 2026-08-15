import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { uploadPhoto } from '../lib/storage'
import { formatDateTime } from '../lib/format'
import { Button, Card, ErrorMessage, Field, Input, Textarea } from './ui'
import PhotoThumb from './PhotoThumb'

export default function ComplaintsSection() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const load = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false })
    if (!fetchError) setComplaints(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!message.trim()) {
      setError('Please enter a message.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      let photo_url = null
      if (photo) {
        photo_url = await uploadPhoto('complaint-photos', photo)
      }
      const { error: insertError } = await supabase.from('complaints').insert({
        name: name.trim() || null,
        message: message.trim(),
        photo_url,
      })
      if (insertError) throw insertError
      setName('')
      setMessage('')
      setPhoto(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await load()
    } catch (err) {
      setError(err.message || 'Failed to submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold text-gray-900">Comments &amp; Complaints</h2>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Name (optional)">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Leave blank to stay anonymous"
              maxLength={80}
            />
          </Field>
          <Field label="Message">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share a comment or complaint about electricity payments…"
              rows={3}
              required
              maxLength={1000}
            />
          </Field>
          <Field label="Photo (optional)">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-gray-600 file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700"
            />
          </Field>
          <ErrorMessage>{error}</ErrorMessage>
          <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
            {submitting ? 'Submitting…' : 'Submit'}
          </Button>
        </form>
      </Card>

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="py-4 text-center text-sm text-gray-500">Loading comments…</p>
        ) : complaints.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">
            No comments yet. Be the first to share.
          </p>
        ) : (
          complaints.map((c) => (
            <Card key={c.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{c.name || 'Anonymous'}</p>
                  <p className="mt-1 text-sm break-words whitespace-pre-wrap text-gray-700">
                    {c.message}
                  </p>
                  {c.photo_url && (
                    <div className="mt-2">
                      <PhotoThumb url={c.photo_url} alt="Complaint photo" />
                    </div>
                  )}
                </div>
                <p className="shrink-0 text-xs whitespace-nowrap text-gray-400">
                  {formatDateTime(c.created_at)}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>
    </section>
  )
}
