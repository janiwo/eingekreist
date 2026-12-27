import { cloudflare } from '@cloudflare/vite-plugin'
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
export default defineConfig({
  // The Cloudflare plugin runs the room server (worker/, wrangler.jsonc) inside the dev server
  // and `vite preview`, and builds it next to the app. Unit tests don't need it.
  plugins: [react(), pageMeta(), ...(process.env.VITEST ? [] : [cloudflare()])],
})
