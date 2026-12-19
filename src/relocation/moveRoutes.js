import { tradeRoute } from '../trade/tradeRoute.js'
import { travelClock } from '../trade/travelClock.js'

export const moveRoutes = (space, camera, settlements) => {
  const routes = new Map()
  const idle = []
  const sync = person => {
    const { move } = person
    const current = routes.get(person)

    if (move && current === undefined) {
      const route = idle.pop() ?? tradeRoute(space, camera, settlements)

      routes.set(person, route)
    } else if (current && move === undefined) {
      current.update(null, null)
      routes.delete(person)
      idle.push(current)
    }
  }
  const update = (now, time, epochProgress, away = false) => {
    for (const [person, route] of routes) {
      const { move: { event, target } } = person

      route.update(event, away ? null : person, target, now, time, true, epochProgress)
    }
  }
  const status = person => {
    const { move: { event } } = person
    const { progress, asleep, waiting } = travelClock(event, Date.now())
    const { boat, transport } = routes.get(person)
    const activity = asleep ? (boat.visible ? 'Спит в лодке' : 'Ночует у костра')
      : waiting ? 'Ждёт рассвета' : boat.visible ? 'Плывёт на лодке' : transport.visible ? 'Едет верхом' : 'Идёт пешком'

    return 'Переселение · ' + activity + ' · ' + Math.floor(progress * 100) + '%'
  }

  return { routes, sync, update, status }
}
