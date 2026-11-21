import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Only the creative presentation layer needs a build. The Node application owns all routes.
const resolveHere = (pathname: string) => fileURLToPath(new URL(pathname, import.meta.url))

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: resolveHere('./migudex/assets/creative'),
    assetsDir: '',
    emptyOutDir: false,
    lib: {
      entry: resolveHere('./src/creative-stage.ts'),
      formats: ['es'],
      fileName: () => 'stage.js',
      cssFileName: 'stage',
    },
  },
})
