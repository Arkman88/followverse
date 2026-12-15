const KEY = 'followverse.visitor'

export const trackVisits = () => {
  let visitor = ''
  const send = activity => {
    void fetch('/api/activity', {
      method: 'POST',
      headers: { 'X-Activity': activity, 'X-Visitor': visitor },
      credentials: 'omit',
      keepalive: true
    }).catch(() => {
      // Сбой статистики не должен мешать загрузке мира.
    })
  }
  const pulse = () => {
    if (document.visibilityState === 'visible') {
      send('presence')
    }
  }

  try {
    const saved = localStorage.getItem(KEY)

    if (saved && /^[a-f0-9]{32}$/.test(saved)) {
      visitor = saved
    } else {
      const id = crypto.randomUUID().replaceAll('-', '')

      localStorage.setItem(KEY, id)
      visitor = id
    }
  } catch {
    // Без постоянного идентификатора учитываем только сам заход.
  }
  send('visit')
  if (visitor) {
    document.addEventListener('visibilitychange', pulse)
    setInterval(pulse, 30_000)
  }
}
