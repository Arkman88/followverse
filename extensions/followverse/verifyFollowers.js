// Earlier names are evidence of a possible partial load, never a source for settlement.
export const verifyFollowers = async (first, previous, reread) => {
  const seen = new Map(previous.map(name => [name.toLowerCase(), name]))
  const attempts = []
  const snapshots = []
  const baseline = new Set(seen.keys())
  const maxAttempts = 3
  let result = first
  let expected = first.expected
  let missing = []

  while (attempts.length < maxAttempts) {
    const { names, timedOut, batches } = result
    const current = new Set(names.map(name => name.toLowerCase()))
    const keys = [...current]
    const same = snapshots.some(prior => prior.size === current.size && keys.every(key => prior.has(key)))
    const restored = attempts.length > 0 && baseline.size === current.size && keys.every(key => baseline.has(key))
    let next

    expected = result.expected ?? expected
    attempts.push(names.length)
    missing = [...seen.values()].filter(name => current.has(name.toLowerCase()) === false)
    if (expected === current.size && result.expected === expected && timedOut !== true) {
      return { names, batches, expected, attempts, missing, verified: true }
    }
    if ((same || restored) && expected === undefined && timedOut !== true && missing.length === 0) {
      return { names, batches, attempts, missing, verified: true }
    }
    while (attempts.length < maxAttempts && next === undefined) {
      const response = await reread().catch(() => null)

      if (response?.names?.length) {
        next = response
      } else {
        attempts.push(response?.error ?? 'ошибка чтения вкладки')
      }
    }
    if (next) {
      for (const name of names) {
        seen.set(name.toLowerCase(), name)
      }
      if (timedOut !== true) {
        snapshots.push(current)
      }
      result = next
    }
  }
  return { names: result.names, batches: result.batches, expected, attempts, missing, verified: false, timedOut: true }
}
