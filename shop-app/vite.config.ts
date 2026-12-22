import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const publicDir = path.resolve(import.meta.dirname, './public')

const serviceWorker = path.resolve(import.meta.dirname, './src/sw.js')

// Files the installed app needs that keep the same name in every version.
const shellFiles = [
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
]

// Publish the service worker with the list of every built file, so the whole app is
// saved for offline use. Any change to the app changes the build id, and that is
// what tells browsers there is a new version to save.
function offlineApp(): Plugin {
  return {
    name: 'offline-app',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const built = Object.values(bundle)
          .filter((file) => !file.fileName.endsWith('.map') && file.fileName !== 'index.html')
          .sort((a, b) => a.fileName.localeCompare(b.fileName))

        const template = fs.readFileSync(serviceWorker, 'utf8').replace(/\r\n/g, '\n')

        const hash = createHash('sha256').update(template)

        // Built files carry a content hash in their name; the shell files do not.
        built.forEach((file) => hash.update(file.fileName))

        const page = bundle['index.html']

        if (page?.type !== 'asset') this.error('index.html is missing from the build.')

        hash.update(page.source)

        shellFiles
          .filter((name) => name !== '/index.html')
          .forEach((name) => hash.update(fs.readFileSync(path.join(publicDir, name))))

        const files = [...shellFiles, ...built.map((file) => `/${file.fileName}`)]

        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: template
            .replace('__BUILD_ID__', hash.digest('hex').slice(0, 12))
            .replace('["__BUILD_FILES__"]', JSON.stringify(files)),
        })
      },
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), offlineApp()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: parseInt(process.env.PORT || '8443'),
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: parseInt(process.env.PORT || '8443'),
  },
})
