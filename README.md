# MIGUDEX · Creative Web

MIGUDEX is Prasant Baral’s local Pokémon field guide, team builder and battle simulator. The Pokédex, all six team slots, the Miku studio and Showdown legality checks share a single local Node server. Vite compiles the interactive cover and the team builder’s TypeScript motion layer. The existing Node and browser architecture keeps team saves, format validation and the four playable routes compatible. The small React field preview keeps its pinned React 18 runtime alongside the original application.

## Start on Windows

Double-click **Start MIGUDEX.cmd** in this folder. It installs missing player dependencies on first use, starts the server and opens the app. Keep using **http://127.0.0.1:5502** in the same browser profile to see your saved teams and collections. A different hostname or port has its own storage. The [Notepad startup guide](./START%20HERE%20-%20MIGUDEX.txt) covers stopping, restarting and troubleshooting.

For development, install Node.js **22.12 or later** with npm and open a terminal in this folder. The first command installs both pinned dependency trees. The build type-checks the creative frontend and writes production assets into the app.

```sh
npm run setup
npm run build
npm start
```

Use `npm.cmd` in Windows PowerShell if its execution policy blocks `npm.ps1`. Stop the foreground server with Ctrl+C. For live editing, run `npm run dev` on the free port. The Vite watcher rebuilds stage assets on save. Refresh your tab for frontend edits and restart the command for server edits. `npm run preview` serves the built version with all APIs. Both start commands bind to the loopback interface.

## Play

New profiles open in Miku’s cyan and pink palette. The **Miku mode** switch in each header also selects Victini’s lime and coral palette. Open **Customize** in any header to choose the background. New profiles use **Solid**. **Matte grain** adds a still paper texture, and **Moving grain** adds a slow particle animation. The finish and palette apply across pages and open tabs on the same origin.

- **Pokédex** groups 1,025 Pokémon by generation, type and favorites. Compare two, read their live move details, change studio scenes or import a collection backup.
- **Team builder** keeps a six-slot team per format. Open a Pokémon, read a strategy, compare candidate builds, then take a concrete set through Showdown legality and save it to the bench. Switch to **Playthrough** to filter against game, level, available moves and items.
- **Battle room** previews both lineups and runs two teams locally against a CPU opponent or another player on the same device. The simulator consumes the same versioned rules modules as the server.

The [player guide](./migudex/GUIDE.md) covers controls, backups and battle flow. The [design guide](./designs.md) describes page composition, both palettes, responsive layouts and motion.

## Architecture

| Location | Owns |
| --- | --- |
| `src/`, `vite.config.ts`, `scripts/develop.mjs` | Typed cover interactions, the builder’s GSAP entrance, stage styles and the production asset build and development watcher. |
| `migudex/` | Application root and CommonJS package. The real Home, Pokédex, Competitive and Battle HTML entry points live here. |
| `migudex/data.js`, `facts.js`, `data/` | Local species and facts, browser API clients and the PokéAPI policy of a 12-second timeout and seven-day cache. |
| `migudex/domain/` | Generation registry, type analysis, role heuristics and versioned JSON validation. |
| `migudex/scripts/`, `competitive-data/` | Rules, format/game registries, source revisions, recommendation evidence, legality and battle-worker assets. |
| `migudex/theme.js`, `experience.js` | Shared studio scene picker and palette, motion preferences, and the three shared background finishes on all four pages. |
| `migudex/server.cjs` | Local HTML/assets, versioned React and battle-worker resources, and the existing HTTP API. |
| `src/worlds.ts`, `src/world-runtime.ts` | Load the visible stage, decode GLBs, manage the WebGL 2 context and adapt the drawing resolution. |
| `src/observatory.ts`, `src/dex-world.ts`, `src/arena.ts` | Stage lighting and camera, the shared Pokédex card scene and battle effects driven by turn and hit events. |
| `migudex/assets/creative/` | Vite bundles, including the lazy Three.js chunks, local Mona Sans font and its SIL Open Font License. |
| `migudex/assets/worlds/` | Packed stages, the reflection map and [third-party notices](./migudex/assets/worlds/LICENSES.txt). |
| `migudex/tests/` | Node unit and contract tests, import/export round trips and Playwright browser tests. |
| `migudex/skills/` | Reference material for developers. Skills are excluded from public HTTP routes. |

The root and application have independent lockfiles. The outer workspace owns Vite, TypeScript and its installed creative tooling. The application pins Pokémon Showdown 0.11.11 and React/React DOM 18.3.1. The stage and builder have separate entries. GSAP is loaded for the builder’s animated artwork. A still composition is available with reduced motion. Keep browser clients same-origin with the Node server.

HTML includes per-page canonical and Open Graph metadata. The Node server uses its bound loopback port in these links. If you serve the app through a public origin, set `MIGUDEX_PUBLIC_ORIGIN` to its absolute HTTP(S) origin before starting the server. Large text assets and API responses use negotiated gzip.

## Rebuild the 3D stages

The four animated GLBs and reflection map ship with the app. Normal setup, frontend builds and play use those local files. To change the stage geometry, edit [observatory.py](./scripts/observatory.py) or [arena.py](./scripts/arena.py). To adjust the reflection map, edit [reflections.py](./scripts/reflections.py). Run the following commands from the workspace root after setup.

```sh
npm run build:worlds
npm run build
npm run test:browser
```

The first command uses Blender in background mode with its bundled Python, NumPy and glTF exporter. Blender 5.3 was used for the shipped assets. The script checks `BLENDER_BIN` first, then the standard Windows Blender Foundation installation folder, then `blender` on PATH. To select one installation in PowerShell, set `$env:BLENDER_BIN = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'`.

[build-worlds.mjs](./scripts/build-worlds.mjs) fetches Greg Zaal’s [Moonless Golf](https://polyhaven.com/a/moonless_golf) panorama under [CC0](https://polyhaven.com/license) when a verified copy is missing from `.cache/worlds/`. It checks the 1K HDR file against a pinned SHA-256 digest. If verification fails, check the source before updating the digest. The browser receives only a 512 × 256 exposure-adjusted WebP for reflections. Playback makes no requests to Poly Haven.

The script exports full and low-detail scenes, then uses the pinned gltfpack package to compress the meshes and sample animation at 24 fps. Keep the named pivots and materials used by the TypeScript scene modules. The script checks all four files for meshes, animations and Meshopt compression before copying them into the app. Keep the [license notices](./migudex/assets/worlds/LICENSES.txt) alongside the assets when distributing a build.

The page loads its Three.js modules as the stage approaches the viewport. The runtime chooses a smaller model for a narrow stage, software rendering or a device reporting four or fewer logical processors. It reduces the drawing buffer after sustained slow frames and pauses hidden stages. The Pokédex shares one procedural scene between active cards. Existing illustrated controls stay usable during loading and if WebGL 2 or model loading fails.

## Tests

```sh
npm run lint
npm run build
npm test
npm --prefix migudex exec -- playwright-core install chromium
npm run test:browser
```

A preinstalled Chromium-family browser can also run the browser suite. Point `MIGUDEX_BROWSER` to the executable before starting the tests. On this Windows computer, Brave is available at the following location.

```powershell
$env:MIGUDEX_BROWSER = "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
npm.cmd run test:browser
```

The core suite uses Node's test runner to exercise validation, coverage, roles, source integrity, historical rules, imports, exports and the HTTP API. The browser suite starts isolated local servers on free ports. It exercises real navigation, bench editing, playthrough guidance, battle interactions and the home stage. Generated stage files should match the latest build before running browser tests.

## Extend the data

- **Generation.** Add a row to `migudex/domain/generations.js`. Supply the matching local source records, artwork and a compatible Showdown rules mod. Compare the era's type chart with the engine.
- **Format or game.** Add the supported format or version-group mapping in `migudex/scripts/registry.cjs`. Supply acquisition records when game-specific advice relies on them. Validate an actual set and a full team under the exact format.
- **Data provider.** Register its request policy in `migudex/data/pokeapi.js` for browser data or its revision and attribution in the server registry for competitive evidence. Keep the source and verification date visible to the player.

The [application reference](./migudex/README.md) lists all HTTP contracts, extension fields, evidence rules and source audit commands.

## Checkpoints and browser data

Run `npm --prefix migudex run backup -- "before changing team editor"` before changes. After checks, run it again with a descriptive release label. Use `node migudex/scripts/verify-backup.cjs "back ups/<actual folder name>"` to verify the printed folder. The Node watcher also checks the application for changes after ten quiet seconds.

Numbered snapshots contain the playable application and its compiled stage. Local Git checkpoints at the workspace root also preserve TypeScript, Vite configuration, launcher and documentation. The earlier Project work edition remains available for recovery. Browser saves travel independently via the workbench’s **Save JSON** and the Pokédex’s **Export collection**. The browser storage contract is documented in the [player guide](./migudex/GUIDE.md).

The app serves DM Sans and Space Grotesk locally so navigation works offline with the same typography. Their [font licenses](./migudex/assets/fonts/) ship with the files.

The [Pokédex footer](./migudex/pokedex.html) credits Pokémon to Nintendo, Creatures and GAME FREAK, and Miku to Crypton Future Media. Those illustrations retain their own rights. See the [Mona Sans license](./migudex/assets/creative/Mona-Sans-OFL.txt), [finish illustration credits](./migudex/assets/finishes/CREDITS.txt) and [3D asset notices](./migudex/assets/worlds/LICENSES.txt).
