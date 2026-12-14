import { defineConfig, loadEnv } from 'vite'

import { requireAdmin } from './server/requireAdmin.js'

const protectAdmin = ({ middlewares, config: { mode } }) => {
  const { ADMIN_PASSWORD } = loadEnv(mode, process.cwd(), 'ADMIN_PASSWORD')

  middlewares.use((request, response, next) => {
    const [pathname] = request.url.split('?')

    if (pathname === '/admin' || pathname === '/admin/') {
      if (requireAdmin(request, response, ADMIN_PASSWORD)) {
        next()
      }
    } else {
      next()
    }
  })
}

export default defineConfig({
  plugins: [{
    name: 'followverse-admin',
    configureServer: protectAdmin,
    configurePreviewServer: protectAdmin
  }]
})
