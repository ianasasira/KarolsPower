// admin-write Edge Function
//
// All admin writes (create/edit/delete on groups, members, payments and
// complaint moderation) are routed through this function. The browser sends
// the shared admin secret as a Bearer token; the function compares it with
// the ADMIN_API_SECRET environment variable and, if it matches, performs the
// write using the service role key (which bypasses RLS).
//
// The anon key held by the public has read-only access (plus complaint
// inserts), so even though the secret ships inside the JS bundle, all
// privileged writes are validated server-side here.
//
// Required secrets (set with `supabase secrets set`):
//   ADMIN_API_SECRET  — same value as VITE_ADMIN_API_SECRET in the frontend
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const WRITABLE_TABLES = ['groups', 'members', 'payments', 'complaints']
const DATE_MS = 24 * 60 * 60 * 1000

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // --- Auth: shared-secret check --------------------------------------
    const token = req.headers.get('Authorization')?.replace('Bearer ', '').trim()
    const secret = Deno.env.get('ADMIN_API_SECRET')
    if (!secret || !token || token !== secret) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const { action, table, data, id } = await req.json()

    // --- Special action: activate a group --------------------------------
    // Closes the currently active group (stamps it done) and starts the new
    // one: start_date = today, due_date = today + 21 days.
    if (action === 'set_active_group') {
      const groupId = data?.group_id
      if (!groupId) return json({ error: 'group_id is required' }, 400)

      const today = new Date()
      const due = new Date(today.getTime() + 21 * DATE_MS)

      const { error: closeError } = await admin
        .from('groups')
        .update({ status: 'done' })
        .eq('status', 'active')
      if (closeError) throw closeError

      const { error: activateError } = await admin
        .from('groups')
        .update({ status: 'active', start_date: isoDate(today), due_date: isoDate(due) })
        .eq('id', groupId)
      if (activateError) throw activateError

      return json({ ok: true })
    }

    // --- Generic CRUD on whitelisted tables ------------------------------
    if (!WRITABLE_TABLES.includes(table)) {
      return json({ error: 'Invalid table' }, 400)
    }

    if (action === 'insert') {
      const { error } = await admin.from(table).insert(data)
      if (error) throw error
      return json({ ok: true })
    }

    if (action === 'update') {
      if (!id) return json({ error: 'id is required' }, 400)
      const { error } = await admin.from(table).update(data).eq('id', id)
      if (error) throw error
      return json({ ok: true })
    }

    if (action === 'delete') {
      if (!id) return json({ error: 'id is required' }, 400)
      const { error } = await admin.from(table).delete().eq('id', id)
      if (error) throw error
      return json({ ok: true })
    }

    return json({ error: 'Invalid action' }, 400)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error'
    return json({ error: message }, 500)
  }
})
