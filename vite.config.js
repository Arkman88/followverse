import { existsSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'

import { requireAdmin } from './server/requireAdmin.js'
import { statistics } from './server/statistics.js'

const protectAdmin = ({ middlewares, config: { mode } }) => {
  const { ADMIN_PASSWORD } = loadEnv(mode, process.cwd(), 'ADMIN_PASSWORD')

  const origin = 'http://localhost:5173'
  const { track, show } = statistics({ origin })
  const { authorize } = requireAdmin({ password: ADMIN_PASSWORD, origin })

  middlewares.use(async (request, response, next) => {
    const [pathname, query] = request.url.split('?')

    if (pathname === '/api/activity') {
      await track(request, response)
    } else if (pathname === '/admin' || pathname === '/admin/') {
      if (await authorize(request, response)) {
        const params = new URLSearchParams(query)

        if (params.has('stats')) {
          await show(response, params.get('stats'))
        } else {
          next()
        }
      }
    } else {
      next()
    }
  })
}

export default defineConfig({
  plugins: [{
    name: 'local-world',
    apply: 'serve',
    transformIndexHtml() {
      if (existsSync('local-world/start.js')) {
        return [{ tag: 'script', attrs: { type: 'module', src: '/local-world/start.js' }, injectTo: 'head' }]
      }
    }
  }, {
    name: 'followverse-admin',
    configureServer: protectAdmin,
    configurePreviewServer: protectAdmin
  }]
})
