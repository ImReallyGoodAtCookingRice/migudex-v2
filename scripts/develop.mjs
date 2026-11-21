import { build } from 'vite'
import application from '../migudex/server.cjs'

// Keep the API, generated stage and browser storage on the same local origin.
const watcher = await build({ build: { watch: {} } })
try {
  await new Promise((resolve, reject) => {
    const onBuild = event => {
      if (event.code === 'ERROR') reject(event.error)
      else if (event.code === 'END') resolve()
      else return
      watcher.off('event', onBuild)
    }
    watcher.on('event', onBuild)
  })
  await application.startServer({ watch: true })
  console.log('Editing the stage? Vite rebuilds it on save. Refresh the browser to see changes.')
} catch (error) {
  await watcher.close()
  console.error(error.code === 'EADDRINUSE'
    ? 'This MIGUDEX port is in use. Close its running server, or choose a separate PORT for this session.'
    : error.message)
  process.exitCode = 1
}
