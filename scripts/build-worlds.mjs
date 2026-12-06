import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pack } from 'gltfpack'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = join(root, '.cache', 'worlds')
const output = join(root, 'migudex', 'assets', 'worlds')
mkdirSync(cache, {recursive: true})
mkdirSync(output, {recursive: true})

function findBlender() {
  if (process.env.BLENDER_BIN) return process.env.BLENDER_BIN
  const folder = join(process.env.ProgramFiles || 'C:/Program Files', 'Blender Foundation')
  if (process.platform === 'win32' && existsSync(folder)) {
    const installed = readdirSync(folder).sort().reverse().map(name => join(folder, name, 'blender.exe'))
    const binary = installed.find(path => existsSync(path))
    if (binary) return binary
  }
  return 'blender'
}

const panorama = join(cache, 'moonless_golf_1k.hdr')
const checksum = '4f597078024bd81429431e872d466d8808653ad62a8bc8c61d8052af7466c3aa'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
if (!existsSync(panorama) || digest(readFileSync(panorama)) !== checksum) {
  const url = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/moonless_golf_1k.hdr'
  const response = await fetch(url, {signal: AbortSignal.timeout(45000)})
  if (!response.ok) throw Error('Poly Haven download failed: ' + response.status)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (digest(bytes) !== checksum) throw Error('The downloaded Moonless Golf panorama has changed')
  writeFileSync(panorama, bytes)
}

const models = ['observatory', 'arena']
const blender = findBlender()
for (const name of [...models, 'reflections']) {
  const run = spawnSync(blender, [
    '--background', '--factory-startup', '--python-exit-code', '1', '--python', join(root, 'scripts', name + '.py'),
  ], {cwd: root, env: {...process.env, MIGUDEX_WORLD_OUT: cache}, stdio: 'inherit', windowsHide: true})
  if (run.error) throw run.error
  if (run.status !== 0) throw Error('Blender failed while generating ' + name)
}

const files = ['moonlight.webp']
for (const name of models) {
  for (const suffix of ['', '-low']) {
    const file = name + suffix + '.glb'
    // Retain the pivots, material names and animation tracks used by the runtime.
    const source = join(cache, file)
    const target = join(cache, 'packed-' + file)
    await pack(['-i', source, '-o', target, '-cc', '-kn', '-km', '-af', '24'], {
      read: path => readFileSync(path),
      write: (path, bytes) => writeFileSync(path, bytes),
    })
    const packed = readFileSync(target)
    const data = JSON.parse(packed.subarray(20, 20 + packed.readUInt32LE(12)).toString())
    if (!data.meshes?.length || !data.animations?.length || !data.extensionsUsed.includes('EXT_meshopt_compression')) {
      throw Error('Incomplete model: ' + file)
    }
    console.log(file, readFileSync(source).length, '->', packed.length, 'bytes')
    files.push(file)
  }
}
// Publish only once both quality levels of both stages have passed inspection.
for (const file of files) {
  const from = file.endsWith('.glb') ? 'packed-' + file : file
  copyFileSync(join(cache, from), join(output, file))
}
