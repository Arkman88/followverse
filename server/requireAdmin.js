import { timingSafeEqual } from 'node:crypto'

export const requireAdmin = ({ headers: { authorization } }, response, password) => {
  const actual = Buffer.from(authorization ?? '')

  response.setHeader('Cache-Control', 'no-store')
  if (password) {
    const expected = Buffer.from('Basic ' + Buffer.from('admin:' + password).toString('base64'))

    if (actual.length === expected.length && timingSafeEqual(actual, expected)) {
      return true
    }
    response.setHeader('WWW-Authenticate', 'Basic realm="Followverse"')
    response.statusCode = 401
  } else {
    response.statusCode = 503
  }
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify({ error: 'Управление недоступно' }))
  return false
}
