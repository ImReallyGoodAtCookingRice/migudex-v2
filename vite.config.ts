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
      entry: {
        stage: resolveHere('./src/creative-stage.ts'),
        worlds: resolveHere('./src/worlds.ts'),
        'builder-motion': resolveHere('./src/builder-motion.ts'),
      },
      formats: ['es'],
      fileName: (_format, name) => name + '.js',
      cssFileName: 'stage',
    },
  },
})
