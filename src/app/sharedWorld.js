export const shared = import.meta.env?.VITE_SHARED === '1'
export let snapshot

export const requestWorld = async (offset, record) => {
  const response = await fetch('/api/world?offset=' + offset, record ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record)
  } : {})
  const result = await response.json()

  if (response.ok) {
    result.receivedMs = Date.now()
    snapshot = result
    return result
  }
  throw new Error(result.error)
}
