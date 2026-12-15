import { existsSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'

import { requireAdmin } from './server/requireAdmin.js'

const protectAdmin = ({ middlewares, config: { mode } }) => {
  const { ADMIN_PASSWORD } = loadEnv(mode, process.cwd(), 'ADMIN_PASSWORD')

  const { authorize } = requireAdmin({ password: ADMIN_PASSWORD, origin: 'http://localhost:5173' })

  middlewares.use(async (request, response, next) => {
    const [pathname] = request.url.split('?')

    if (pathname === '/admin' || pathname === '/admin/') {
      if (await authorize(request, response)) {
        next()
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
