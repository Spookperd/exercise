// Network helpers for the Apps Script sheet. The URL is passed in from useStore.js.

/** POST one session snapshot. Resolves true on success, false on any failure. */
export async function postPayload(url, payload) {
  try {
    const res = await fetch(url, { method: 'POST', body: JSON.stringify(payload) })
    if (!res.ok && res.type !== 'opaque') return false
    try {
      const json = await res.json()
      return json.ok !== false
    } catch (_) {
      return res.ok
    }
  } catch (_) {
    return false
  }
}

/** GET all sessions from the sheet. Throws on failure. */
export async function fetchSessions(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Sheet request failed')
  const json = await res.json()
  if (!json.ok) throw new Error(json.error || 'Sheet error')
  return json.sessions || []
}
