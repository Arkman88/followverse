import { readFileSync } from 'node:fs'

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
    name: 'followverse-sources',
    transformIndexHtml(html) {
      const sources = readFileSync(new URL('./public/sources.txt', import.meta.url), 'utf8')
      const content = sources.trim().replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replace(/https:\/\/[^\s"<>]+/g, '<a href="$&" target="_blank" rel="noopener noreferrer">$&</a>')

      return html.replace('<!-- map-sources -->', () => content)
    }
  }, {
    name: 'followverse-admin',
    configureServer: protectAdmin,
    configurePreviewServer: protectAdmin
  }]
})
