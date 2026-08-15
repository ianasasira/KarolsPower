import { supabase } from './supabase'
import { getAdminToken } from './auth'

// All admin writes go through the admin-write Edge Function, which checks the
// shared secret server-side and performs the write with the service role key.
// The anon key has no write policies on groups/members/payments.
export async function adminWrite({ action, table, data, id }) {
  const { data: result, error } = await supabase.functions.invoke('admin-write', {
    body: { action, table, data, id },
    headers: { Authorization: `Bearer ${getAdminToken()}` },
  })

  if (error) {
    throw new Error(error.message || 'Request failed')
  }
  if (result?.error) {
    throw new Error(result.error)
  }
  return result
}
