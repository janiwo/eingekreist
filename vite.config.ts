import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport, type Plugin } from 'vite'

/**
 * Writes the search and link-preview tags and the plain-text description into index.html
 * (src/meta/html.ts). Loaded through Vite because the app's modules use extensionless imports.
 */
function pageMeta(): Plugin {
  return {
    name: 'eingekreist-page-meta',
    async transformIndexHtml(html) {
      const { module } = await runnerImport<{ renderIndexHtml: (html: string) => string }>('/src/meta/html.ts', {
        configFile: false,
        logLevel: 'error',
      })
      return module.renderIndexHtml(html)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // The production build is served from GitHub Pages at https://janiwo.github.io/eingekreist/.
  // `npm run preview` mirrors that; dev server, e2e tests and screenshots keep running at the root.
  base: command === 'build' || isPreview ? '/eingekreist/' : '/',
  plugins: [react(), pageMeta()],
}))
